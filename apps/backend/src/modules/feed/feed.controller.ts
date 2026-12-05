/**
 * FamilyHub - apps/backend/src/modules/feed/feed.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { FeedService } from './feed.service';

@Controller()
/** export class definition. */
export class FeedController {
  constructor(private readonly feed: FeedService) {}

  @Get('families/:familyId/feed')
  list(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Query('cursor') cursor?: string, @Query('limit') limit?: string) {
    return this.feed.listFeed(familyId, user.userId, cursor, limit ? Number(limit) : 20);
  }

  @Post('families/:familyId/posts')
  create(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: { body?: string; type?: string; mediaAssetIds?: string[] }) {
    return this.feed.createPost(familyId, user.userId, body);
  }

  @Get('posts/:postId')
  get(@Param('postId') postId: string, @CurrentUser() user: AuthUser) {
    return this.feed.getPost(postId, user.userId);
  }

  @Patch('posts/:postId')
  update(@Param('postId') postId: string, @CurrentUser() user: AuthUser, @Body() body: { body?: string }) {
    return this.feed.updatePost(postId, user.userId, body);
  }

  @Delete('posts/:postId')
  remove(@Param('postId') postId: string, @CurrentUser() user: AuthUser) {
    return this.feed.deletePost(postId, user.userId);
  }

  @Get('posts/:postId/comments')
  comments(@Param('postId') postId: string, @CurrentUser() user: AuthUser) {
    return this.feed.listComments(postId, user.userId);
  }

  @Post('posts/:postId/comments')
  addComment(@Param('postId') postId: string, @CurrentUser() user: AuthUser, @Body() body: { body: string; parentCommentId?: string }) {
    return this.feed.addComment(postId, user.userId, body);
  }

  @Patch('comments/:commentId')
  updateComment(@Param('commentId') commentId: string, @CurrentUser() user: AuthUser, @Body() body: { body: string }) {
    return this.feed.updateComment(commentId, user.userId, body);
  }

  @Delete('comments/:commentId')
  deleteComment(@Param('commentId') commentId: string, @CurrentUser() user: AuthUser) {
    return this.feed.deleteComment(commentId, user.userId);
  }

  @Post('posts/:postId/reactions')
  react(@Param('postId') postId: string, @CurrentUser() user: AuthUser, @Body() body: { type: string }) {
    return this.feed.react(postId, user.userId, body.type ?? 'like');
  }

  @Post('comments/:commentId/reactions')
  reactComment(@Param('commentId') commentId: string, @CurrentUser() user: AuthUser, @Body() body: { type: string }) {
    return this.feed.reactComment(commentId, user.userId, body.type ?? 'like');
  }
}
