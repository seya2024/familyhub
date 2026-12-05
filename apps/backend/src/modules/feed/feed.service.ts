/**
 * FamilyHub - apps/backend/src/modules/feed/feed.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
/** export class definition. */
export class FeedService {
  constructor(private readonly prisma: PrismaService, private readonly memberships: MembershipsService, private readonly notifications: NotificationsService) {}

  /** Handles this operation. */
  async listFeed(familyId: string, userId: string, cursor?: string, limit = 20) {
    const member = await this.memberships.requireActiveMembership(familyId, userId);
    const items = await this.prisma.post.findMany({
      where: { familyId, deletedAt: null, ...(cursor ? { publishedAt: { lt: new Date(cursor) } } : {}) },
      include: { author: { include: { user: { include: { profile: true } } } }, media: { include: { media: true } }, _count: { select: { comments: true } } },
      orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }, { id: 'desc' }],
      take: Math.min(limit, 100),
    });
    // Attach reaction breakdown (like/love/etc) and viewer's reaction for each post.
    const ids = items.map((p: any) => p.id);
    const reactions = ids.length ? await this.prisma.reaction.findMany({ where: { targetType: 'post', targetId: { in: ids } }, select: { targetId: true, type: true, memberId: true } }) : [];
    const byPost: Record<string, { counts: Record<string, number>; myReaction: string | null }> = {};
    for (const id of ids) byPost[id] = { counts: {}, myReaction: null };
    for (const r of reactions as any[]) {
      const entry = byPost[r.targetId]; if (!entry) continue;
      entry.counts[r.type] = (entry.counts[r.type] || 0) + 1;
      if (r.memberId === (member as any).id) entry.myReaction = r.type;
    }
    const data = items.map((p: any) => ({ ...p, reactionSummary: byPost[p.id]?.counts || {}, myReaction: byPost[p.id]?.myReaction || null, reactionCount: Object.values(byPost[p.id]?.counts || {}).reduce((a: number, b: any) => a + Number(b), 0) }));
    const nextCursor = items.length === limit ? items[items.length - 1].publishedAt.toISOString() : null;
    return { data, page: { nextCursor, hasMore: !!nextCursor } };
  }

  /** Handles this operation. */
  async createPost(familyId: string, userId: string, body: { body?: string; type?: any; mediaAssetIds?: string[] }) {
    const member = await this.memberships.requireActiveMembership(familyId, userId);
    return this.prisma.post.create({
      data: {
        familyId,
        authorMembershipId: member.id,
        body: body.body,
        type: body.type ?? 'text',
        media: body.mediaAssetIds?.length ? { create: body.mediaAssetIds.map((id, i) => ({ mediaAssetId: id, familyId, sortOrder: i })) } : undefined,
      },
      include: { media: { include: { media: true } } },
    });
  }

  /** Handles this operation. */
  async getPost(postId: string, userId: string) {
    const post = await this.prisma.post.findUnique({ where: { id: postId }, include: { media: { include: { media: true } }, author: { include: { user: { include: { profile: true } } } } } });
    if (!post || post.deletedAt) throw new NotFoundException('Post not found');
    await this.memberships.requireActiveMembership(post.familyId, userId);
    return post;
  }

  /** Handles this operation. */
  async deletePost(postId: string, userId: string) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');
    const member = await this.memberships.requireActiveMembership(post.familyId, userId);
    const canModerate = ['owner', 'admin', 'moderator'].includes(member.role);
    if (post.authorMembershipId !== member.id && !canModerate) throw new ForbiddenException('Cannot delete this post');
    return this.prisma.post.update({ where: { id: postId }, data: { deletedAt: new Date() } });
  }

  /** Edits a post body (author or moderator). */
  async updatePost(postId: string, userId: string, body: { body?: string }) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post || post.deletedAt) throw new NotFoundException('Post not found');
    const member = await this.memberships.requireActiveMembership(post.familyId, userId);
    const canModerate = ['owner', 'admin', 'moderator'].includes(member.role);
    if (post.authorMembershipId !== member.id && !canModerate) throw new ForbiddenException('Cannot edit this post');
    return this.prisma.post.update({ where: { id: postId }, data: { body: body.body ?? post.body, editedAt: new Date() } });
  }

  /** Adds a comment to a post. */
  async addComment(postId: string, userId: string, body: { body: string; parentCommentId?: string }) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post || post.deletedAt) throw new NotFoundException('Post not found');
    const member = await this.memberships.requireActiveMembership(post.familyId, userId);
    const [comment] = await this.prisma.$transaction([
      this.prisma.comment.create({ data: { familyId: post.familyId, postId, authorMembershipId: member.id, body: body.body, parentCommentId: body.parentCommentId } }),
      this.prisma.post.update({ where: { id: postId }, data: { commentCount: { increment: 1 } } }),
    ]);
    // Notify post author (if different user).
    const postAuthor = await this.prisma.familyMembership.findUnique({ where: { id: post.authorMembershipId } });
    if (postAuthor?.userId && postAuthor.userId !== userId) {
      await this.notifications.create({ userId: postAuthor.userId, familyId: post.familyId, type: 'comment', title: 'New comment on your post', body: body.body.slice(0, 120), dataJson: { postId } });
    }
    return comment;
  }

  /** Edits a comment (author only). */
  async updateComment(commentId: string, userId: string, body: { body: string }) {
    const comment = await this.prisma.comment.findUnique({ where: { id: commentId }, include: { post: true } });
    if (!comment || comment.deletedAt) throw new NotFoundException('Comment not found');
    const member = await this.memberships.requireActiveMembership(comment.familyId, userId);
    if (comment.authorMembershipId !== member.id) throw new ForbiddenException('Cannot edit this comment');
    return this.prisma.comment.update({ where: { id: commentId }, data: { body: body.body, editedAt: new Date() } });
  }

  /** Deletes a comment (author or moderator). */
  async deleteComment(commentId: string, userId: string) {
    const comment = await this.prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment || comment.deletedAt) throw new NotFoundException('Comment not found');
    const member = await this.memberships.requireActiveMembership(comment.familyId, userId);
    const canModerate = ['owner','admin','moderator'].includes(member.role);
    if (comment.authorMembershipId !== member.id && !canModerate) throw new ForbiddenException('Cannot delete this comment');
    const ops: any[] = [this.prisma.comment.update({ where: { id: commentId }, data: { deletedAt: new Date() } })];
    if (comment.postId) ops.push(this.prisma.post.update({ where: { id: comment.postId }, data: { commentCount: { decrement: 1 } } }));
    const [deleted] = await this.prisma.$transaction(ops);
    return deleted;
  }

  /** Handles this operation. */
  async listComments(postId: string, userId: string) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');
    const member = await this.memberships.requireActiveMembership(post.familyId, userId);
    const comments = await this.prisma.comment.findMany({ where: { postId, deletedAt: null }, include: { author: { include: { user: { include: { profile: true } } } } }, orderBy: { createdAt: 'asc' } });
    const ids = comments.map((c: any) => c.id);
    const reactions = ids.length ? await this.prisma.reaction.findMany({ where: { targetType: 'comment', targetId: { in: ids } }, select: { targetId: true, type: true, memberId: true } }) : [];
    const map: Record<string, { counts: Record<string, number>; myReaction: string | null }> = {};
    for (const id of ids) map[id] = { counts: {}, myReaction: null };
    for (const r of reactions as any[]) { const e = map[r.targetId]; if (!e) continue; e.counts[r.type] = (e.counts[r.type] || 0) + 1; if (r.memberId === (member as any).id) e.myReaction = r.type; }
    return comments.map((c: any) => ({ ...c, reactionSummary: map[c.id]?.counts || {}, myReaction: map[c.id]?.myReaction || null, reactionCount: Object.values(map[c.id]?.counts || {}).reduce((a: number, b: any) => a + Number(b), 0) }));
  }

  /** Reacts to a post. */
  async react(postId: string, userId: string, type: string) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post || post.deletedAt) throw new NotFoundException('Post not found');
    const member = await this.memberships.requireActiveMembership(post.familyId, userId);
    const reaction = await this.prisma.reaction.upsert({
      where: { targetType_targetId_memberId: { targetType: 'post', targetId: postId, memberId: member.id } },
      create: { familyId: post.familyId, targetType: 'post', targetId: postId, memberId: member.id, type },
      update: { type },
    });
    // Keep denormalized reaction count in sync for quick display.
    const total = await this.prisma.reaction.count({ where: { targetType: 'post', targetId: postId } });
    await this.prisma.post.update({ where: { id: postId }, data: { reactionCount: total } });
    const postAuthor = await this.prisma.familyMembership.findUnique({ where: { id: post.authorMembershipId } });
    if (postAuthor?.userId && postAuthor.userId !== userId) {
      await this.notifications.create({ userId: postAuthor.userId, familyId: post.familyId, type: 'reaction', title: 'Someone reacted to your post', body: type, dataJson: { postId, reactionType: type } });
    }
    return { ...reaction, reactionCount: total };
  }

  /** Reacts to a comment. */
  async reactComment(commentId: string, userId: string, type: string) {
    const comment = await this.prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment || comment.deletedAt) throw new NotFoundException('Comment not found');
    const member = await this.memberships.requireActiveMembership(comment.familyId, userId);
    return this.prisma.reaction.upsert({
      where: { targetType_targetId_memberId: { targetType: 'comment', targetId: commentId, memberId: member.id } },
      create: { familyId: comment.familyId, targetType: 'comment', targetId: commentId, memberId: member.id, type },
      update: { type },
    });
  }
}
