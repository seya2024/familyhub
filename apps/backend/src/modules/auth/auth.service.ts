/**
 * Auth service.
 *
 * Handles registration, login, token refresh, logout, and Google sign-in.
 * Passwords are hashed with Argon2id. Refresh tokens are random, stored hashed,
 * and rotated on each refresh.
 */
import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { assertHumanDob, normalizeEmail, normalizeEthiopianPhone, phoneLookupCandidates } from './utils/auth.validators';

type SessionMeta = { ip?: string; userAgent?: string; deviceName?: string };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  // Normalize phone numbers so we store/compare them consistently.
  private normalizePhone(raw?: string | null) {
    const v = (raw || '').trim().replace(/[\s()-]/g, '');
    if (!v) return null;
    if (/^\+251\d{9}$/.test(v)) return v;
    if (/^0[79]\d{8}$/.test(v)) return '+251' + v.slice(1);
    return v;
  }
  private phoneLookupCandidates(raw: string) {
    const v = (raw || '').trim().replace(/[\s()-]/g, '');
    const out = new Set<string>();
    if (v) out.add(v);
    const n = this.normalizePhone(v);
    if (n) out.add(n);
    if (/^\+251\d{9}$/.test(v)) out.add('0' + v.slice(4));
    if (/^0[79]\d{8}$/.test(v)) out.add('+251' + v.slice(1));
    return [...out];
  }

  /** Register a new user, validate inputs, and create the first session. */
  async register(dto: { email: string; password: string; displayName: string; phone: string; dateOfBirth?: string; notRobot?: boolean }, meta: SessionMeta) {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new BadRequestException('Email already in use');

    // Hash password before saving (never store plain text).
    const passwordHash = await argon2.hash(dto.password);
    const phone = this.normalizePhone(dto.phone);
    // DOB is optional on signup; if provided, validate age/range.
    const dob = dto.dateOfBirth ? assertHumanDob(dto.dateOfBirth, 1, 100) : null;

    // Prevent duplicate accounts with the same phone number.
    if (phone) {
      const existingPhone = await this.prisma.user.findFirst({ where: { phone: { in: this.phoneLookupCandidates(phone) } } });
      if (existingPhone) throw new BadRequestException('Phone number already in use');
    }

    const user = await this.prisma.user.create({
      data: {
        email,
        phone,
        passwordHash,
        profile: { create: { displayName: dto.displayName.trim(), ...(dob ? { dateOfBirth: dob } : {}) } },
      },
      include: { profile: true },
    });

    const safe = user!;
    const tokens = await this.issueTokens(safe.id, safe.email, safe.isPlatformAdmin, meta);
    return { user: this.safeUser(safe), ...tokens };
  }

  /** Sign in with email/phone and password, then issue tokens. */
  async login(dto: { email: string; password: string }, meta: SessionMeta) {
    const identifier = (dto.email || '').trim();
    const isEmail = identifier.includes('@');
    // Allow login by email or phone.
    const user = isEmail
      ? await this.prisma.user.findUnique({ where: { email: identifier.toLowerCase() }, include: { profile: true } })
      : await this.prisma.user.findFirst({ where: { phone: { in: this.phoneLookupCandidates(identifier) } }, include: { profile: true } });

    // Keep error generic to avoid account enumeration.
    if (!user || user.deletedAt || user.status !== 'active') throw new UnauthorizedException('Invalid credentials');

    const ok = await argon2.verify(user.passwordHash, dto.password).catch(() => false);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    // Track basic activity timestamps.
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date(), lastActiveAt: new Date() } });
    const tokens = await this.issueTokens(user.id, user.email, user.isPlatformAdmin, meta);
    return { user: this.safeUser(user), ...tokens };
  }

  /** Validate the refresh session, rotate it, and issue new tokens. */
  async refresh(rawRefreshToken: string | undefined, meta: SessionMeta) {
    if (!rawRefreshToken) throw new UnauthorizedException('Missing refresh token');

    // We only store a hash of the refresh token in DB.
    const tokenHash = this.hashToken(rawRefreshToken);
    const session = await this.prisma.userSession.findUnique({ where: { refreshTokenHash: tokenHash }, include: { user: { include: { profile: true } } } });

    // Missing, revoked, or expired session means the token is not usable.
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      // If a revoked token is reused, revoke the whole token family.
      if (session?.revokedAt) {
        await this.prisma.userSession.updateMany({ where: { tokenFamilyId: session.tokenFamilyId, revokedAt: null }, data: { revokedAt: new Date() } });
      }
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Rotate: revoke current session, then issue a new one in the same family.
    await this.prisma.userSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    const tokens = await this.issueTokens(session.user.id, session.user.email, session.user.isPlatformAdmin, meta, session.tokenFamilyId);
    await this.prisma.userSession.update({ where: { refreshTokenHash: this.hashToken(tokens.refreshToken) }, data: { replacedBySessionId: undefined } }).catch(() => undefined);
    return { user: this.safeUser(session.user), ...tokens };
  }

  /** Revoke the refresh session (logout). */
  async logout(rawRefreshToken: string | undefined) {
    if (!rawRefreshToken) return { success: true };
    const tokenHash = this.hashToken(rawRefreshToken);
    await this.prisma.userSession.updateMany({ where: { refreshTokenHash: tokenHash, revokedAt: null }, data: { revokedAt: new Date() } });
    return { success: true };
  }

  /** Get the current user record for the session. */
  async me(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
    if (!user) throw new UnauthorizedException();
    return this.safeUser(user);
  }

  /** Sign in/up with Google ID token (Google Identity Services). */
  async googleLogin(dto: { credential: string }, meta: SessionMeta) {
    const credential = (dto.credential || '').trim();
    if (!credential) throw new BadRequestException('Missing Google credential');
    // Verify token with Google (no secret stored in code).
    const resp = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
    if (!resp.ok) throw new UnauthorizedException('Invalid Google sign-in token');
    const payload: any = await resp.json();
    const email = String(payload?.email || '').toLowerCase().trim();
    const emailVerified = String(payload?.email_verified) === 'true' || payload?.email_verified === true;
    const aud = String(payload?.aud || '');
    const expectedAud = (this.config.get<string>('GOOGLE_CLIENT_ID') || process.env.GOOGLE_CLIENT_ID || '').trim();
    if (expectedAud && aud !== expectedAud) throw new UnauthorizedException('Google token audience mismatch');
    if (!email || !emailVerified) throw new UnauthorizedException('Google account email is not verified');

    let user = await this.prisma.user.findUnique({ where: { email }, include: { profile: true } });
    if (user && (user.deletedAt || user.status !== 'active')) throw new UnauthorizedException('Account is not active');
    if (!user) {
      const randomPasswordHash = await argon2.hash(randomBytes(32).toString('hex') + Date.now());
      const displayName = String(payload?.name || email.split('@')[0] || 'User').slice(0, 120);
      const avatarUrl = payload?.picture ? String(payload.picture) : undefined;
      user = await this.prisma.user.create({
        data: {
          email,
          passwordHash: randomPasswordHash,
          emailVerifiedAt: new Date(),
          profile: { create: { displayName, avatarUrl } },
        },
        include: { profile: true },
      });
    } else {
      // Update profile avatar/name if missing.
      const displayName = user.profile?.displayName || String(payload?.name || '').slice(0, 120) || undefined;
      const avatarUrl = user.profile?.avatarUrl || (payload?.picture ? String(payload.picture) : undefined);
      await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date(), lastActiveAt: new Date(), emailVerifiedAt: user.emailVerifiedAt || new Date() } });
      if (user.profile) {
        await this.prisma.userProfile.update({ where: { userId: user.id }, data: { ...(displayName ? { displayName } : {}), ...(avatarUrl ? { avatarUrl } : {}) } }).catch(() => undefined);
      }
      user = await this.prisma.user.findUnique({ where: { id: user.id }, include: { profile: true } }) as any;
    }
    if (!user) throw new UnauthorizedException('Account not found');
    const tokens = await this.issueTokens(user.id, user.email, user.isPlatformAdmin, meta);
    return { user: this.safeUser(user), ...tokens };
  }

  private async issueTokens(userId: string, email: string | null, isPlatformAdmin: boolean, meta: SessionMeta, tokenFamilyId?: string) {
    const accessToken = await this.jwt.signAsync(
      { sub: userId, email, isPlatformAdmin },
      {
        secret: this.config.get<string>('JWT_ACCESS_SECRET') ?? 'change-me-access-secret',
        expiresIn: (this.config.get<string>('JWT_ACCESS_TTL') ?? '15m') as any,
      },
    );
    const refreshToken = randomBytes(48).toString('base64url');
    const refreshTokenHash = this.hashToken(refreshToken);
    const days = Number(this.config.get<string>('JWT_REFRESH_TTL_DAYS') ?? 30);
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    await this.prisma.userSession.create({
      data: {
        userId,
        refreshTokenHash,
        tokenFamilyId: tokenFamilyId ?? randomUUID(),
        ip: meta.ip,
        userAgent: meta.userAgent,
        deviceName: meta.deviceName,
        expiresAt,
      },
    });
    return { accessToken, refreshToken, expiresAt };
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private safeUser(user: any) {
    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      status: user.status,
      isPlatformAdmin: user.isPlatformAdmin,
      displayName: user.profile?.displayName || null,
      avatarUrl: user.profile?.avatarUrl || null,
      profile: user.profile,
      createdAt: user.createdAt,
    };
  }
}
