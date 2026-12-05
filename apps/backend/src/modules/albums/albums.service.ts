/**
 * FamilyHub - apps/backend/src/modules/albums/albums.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';

@Injectable()
/** export class definition. */
export class AlbumsService {
  constructor(private readonly prisma: PrismaService, private readonly memberships: MembershipsService) {}

  /** Adds display URL for local/S3-backed media assets. */
  private withMediaUrls<T extends { media?: any[] }>(album: T): T {
    if (!album || !Array.isArray((album as any).media)) return album;
    const endpoint = process.env.S3_ENDPOINT ?? 'http://localhost:9000';
    return {
      ...album,
      media: (album as any).media.map((item: any) => {
        const m = item?.media;
        if (!m) return item;
        const url = m.bucket === 'local' ? `/uploads/${m.storageKey}` : (m.url || `${endpoint}/${m.bucket}/${m.storageKey}`);
        return { ...item, media: { ...m, url, downloadUrl: url } };
      }),
    } as T;
  }

  /** Handles this operation. */
  async list(familyId: string, userId: string) {
    await this.memberships.requireActiveMembership(familyId, userId);
    const items = await this.prisma.album.findMany({ where: { familyId, deletedAt: null }, include: { media: { include: { media: true } } }, orderBy: { createdAt: 'desc' } });
    return items.map((a) => this.withMediaUrls(a));
  }
  /** Handles this operation. */
  async create(familyId: string, userId: string, dto: { title: string; description?: string }) { const m = await this.memberships.requireActiveMembership(familyId, userId); return this.prisma.album.create({ data: { familyId, createdByMembershipId: m.id, title: dto.title, description: dto.description } }); }
  /** Handles this operation. */
  async get(albumId: string, userId: string) { const a = await this.prisma.album.findUnique({ where: { id: albumId }, include: { media: { include: { media: true } } } }); if (!a) throw new NotFoundException('Album not found'); await this.memberships.requireActiveMembership(a.familyId, userId); return this.withMediaUrls(a); }
  /** Handles this operation. */
  async addMedia(albumId: string, userId: string, mediaAssetId: string) { const a = await this.prisma.album.findUnique({ where: { id: albumId } }); if (!a) throw new NotFoundException('Album not found'); await this.memberships.requireActiveMembership(a.familyId, userId); return this.prisma.albumMedia.create({ data: { albumId, mediaAssetId, familyId: a.familyId } }); }
}
