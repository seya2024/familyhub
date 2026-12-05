/**
 * FamilyHub - apps/backend/src/modules/auth/auth.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Get, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Public } from '../../common/auth/public.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { AuthService } from './auth.service';
import { GoogleAuthDto, LoginDto, RefreshDto, RegisterDto } from './dto/auth.dto';

@Controller('auth')
/** export class definition. */
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  /** Handles this operation. */
  async register(@Body() dto: RegisterDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.register(dto, this.meta(req));
    this.setRefreshCookie(res, result.refreshToken);
    return { user: result.user, accessToken: result.accessToken };
  }

  @Public()
  @Post('login')
  /** Handles this operation. */
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.login(dto, this.meta(req));
    this.setRefreshCookie(res, result.refreshToken);
    return { user: result.user, accessToken: result.accessToken };
  }

  @Public()
  @Post('refresh')
  /** Handles this operation. */
  async refresh(@Body() body: RefreshDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.[this.cookieName()] ?? body.refreshToken;
    const result = await this.auth.refresh(token, this.meta(req));
    this.setRefreshCookie(res, result.refreshToken);
    return { user: result.user, accessToken: result.accessToken };
  }

  @Post('logout')
  /** Handles this operation. */
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.[this.cookieName()];
    await this.auth.logout(token);
    res.clearCookie(this.cookieName(), { path: '/api/v1/auth' });
    return { success: true };
  }

  @Public()
  @Get('google/config')
  /** Public Google client config (client ID is not a secret). */
  googleConfig() {
    return { clientId: process.env.GOOGLE_CLIENT_ID || '', enabled: !!process.env.GOOGLE_CLIENT_ID };
  }

  @Public()
  @Post('google')
  /** Sign in or sign up with Google (ID token). */
  async google(@Body() dto: GoogleAuthDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.googleLogin(dto, this.meta(req));
    this.setRefreshCookie(res, result.refreshToken);
    return { user: result.user, accessToken: result.accessToken };
  }

  @Get('me')
  /** Handles this operation. */
  async me(@CurrentUser() user: AuthUser) {
    if (!user?.userId) throw new UnauthorizedException();
    return this.auth.me(user.userId);
  }

  private meta(req: Request) {
    return { ip: req.ip, userAgent: req.headers['user-agent'], deviceName: undefined };
  }

  private cookieName() {
    return process.env.REFRESH_COOKIE_NAME ?? 'fh_refresh';
  }

  private setRefreshCookie(res: Response, token: string) {
    const secure = (process.env.REFRESH_COOKIE_SECURE ?? 'false') === 'true';
    res.cookie(this.cookieName(), token, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/api/v1/auth',
      maxAge: Number(process.env.JWT_REFRESH_TTL_DAYS ?? 30) * 24 * 60 * 60 * 1000,
    });
  }
}
