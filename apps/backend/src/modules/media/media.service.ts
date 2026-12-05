/**
 * FamilyHub - apps/backend/src/modules/media/media.service.ts
 * Purpose: media upload (dev/local + presigned placeholder) and media queries.
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';

@Injectable()
/** export class definition. */
export class MediaService {
  constructor(private readonly prisma: PrismaService, private readonly memberships: MembershipsService) {}

  /** Creates a media upload URL (dev/local presigned placeholder). */
  async createUploadUrl(familyId: string, userId: string, dto: { filename?: string; originalName?: string; mimeType: string; sizeBytes?: number; purpose?: string }) {
    const member = await this.memberships.requireActiveMembership(familyId, userId);
    const id = randomUUID();
    const filename = (dto.filename || dto.originalName || `upload-${Date.now()}`).trim();
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_') || `upload-${Date.now()}`;
    const key = `families/${familyId}/${new Date().getFullYear()}/${id}-${safeName}`;
    const bucket = process.env.S3_BUCKET ?? 'familyhub';
    const asset = await this.prisma.mediaAsset.create({
      data: { id, familyId, ownerMembershipId: member.id, purpose: dto.purpose || 'family_media', storageKey: key, bucket, originalFilename: filename, mimeType: dto.mimeType || 'application/octet-stream', sizeBytes: dto.sizeBytes, status: 'pending' },
    });
    // Local/dev presigned URL placeholder. Production should use S3 presigner.
    const endpoint = process.env.S3_ENDPOINT ?? 'http://localhost:9000';
    const uploadUrl = `${endpoint}/${bucket}/${key}?uploadId=${id}&signature=dev`;
    return { asset, uploadUrl, method: 'PUT', headers: { 'Content-Type': dto.mimeType || 'application/octet-stream' } };
  }

  /** Uploads a photo/file directly (local dev storage) and creates a ready media asset. */
  async uploadDirect(familyId: string, userId: string, dto: { originalName: string; mimeType: string; dataBase64: string }) {
    const member = await this.memberships.requireActiveMembership(familyId, userId);
    const id = randomUUID();
    const safeName = (dto.originalName || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_');
    const relDir = join('families', familyId, String(new Date().getFullYear()));
    const absDir = join(process.cwd(), 'uploads', relDir);
    if (!existsSync(absDir)) mkdirSync(absDir, { recursive: true });
    const fileName = `${id}-${safeName}`;
    const absPath = join(absDir, fileName);
    const base64 = (dto.dataBase64 || '').replace(/^data:[^;]+;base64,/, '');
    const buf = Buffer.from(base64, 'base64');
    writeFileSync(absPath, buf);
    const storageKey = relDir.replace(/\\/g, '/') + '/' + fileName;
    const url = `/uploads/${storageKey}`;
    const asset = await this.prisma.mediaAsset.create({
      data: { id, familyId, ownerMembershipId: member.id, purpose: 'family_media', storageKey, bucket: 'local', originalFilename: dto.originalName, mimeType: dto.mimeType || 'application/octet-stream', sizeBytes: buf.length, status: 'ready' },
    });
    return { ...asset, url, downloadUrl: url };
  }

  /** Handles this operation. */
  async complete(mediaId: string, userId: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: mediaId } });
    if (!asset) throw new NotFoundException('Media not found');
    await this.memberships.requireActiveMembership(asset.familyId, userId);
    return this.prisma.mediaAsset.update({ where: { id: mediaId }, data: { status: 'ready' } });
  }

  /** Builds a browser-usable URL for a stored media asset. */
  private mapMediaUrl(asset: any) {
    if (!asset) return asset;
    const endpoint = process.env.S3_ENDPOINT ?? 'http://localhost:9000';
    if (asset.bucket === 'local') {
      const url = `/uploads/${asset.storageKey}`;
      return { ...asset, url, downloadUrl: url };
    }
    // S3/MinIO object URL (public/dev) or proxy-style endpoint; real signed GET is handled by getSignedUrl when configured.
    return { ...asset, url: asset.url || `${endpoint}/${asset.bucket}/${asset.storageKey}`, downloadUrl: `${endpoint}/${asset.bucket}/${asset.storageKey}` };
  }

  /** Handles this operation. */
  async get(mediaId: string, userId: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: mediaId } });
    if (!asset) throw new NotFoundException('Media not found');
    await this.memberships.requireActiveMembership(asset.familyId, userId);
    return this.mapMediaUrl(asset);
  }

  /** Handles this operation. */
  async listFamily(familyId: string, userId: string) {
    await this.memberships.requireActiveMembership(familyId, userId);
    const items = await this.prisma.mediaAsset.findMany({ where: { familyId, deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 100 });
    return items.map((m) => this.mapMediaUrl(m));
  }
}
