/**
 * FamilyHub - apps/backend/src/modules/messaging/realtime.gateway.ts
 * Purpose: Socket.IO realtime gateway (authenticated) for chat/presence-ready events.
 */
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@WebSocketGateway({
  cors: { origin: (process.env.WEB_ORIGIN ?? 'http://localhost:4200').split(','), credentials: true },
  namespace: '/realtime',
})
export class RealtimeGateway {
  @WebSocketServer() server!: Server;

  constructor(private readonly jwt: JwtService, private readonly prisma: PrismaService) {}

  /** Authenticate socket and join a personal room. */
  async handleConnection(client: Socket) {
    try {
      const token = (client.handshake.auth?.token as string) || (client.handshake.headers?.authorization || '').toString().replace(/^Bearer\s+/i, '');
      if (!token) return client.disconnect(true);
      const payload: any = await this.jwt.verifyAsync(token, { secret: process.env.JWT_ACCESS_SECRET || 'dev-secret' });
      const userId = payload?.sub || payload?.userId;
      if (!userId) return client.disconnect(true);
      (client.data as any).userId = userId;
      client.join(`user:${userId}`);
    } catch {
      client.disconnect(true);
    }
  }

  /** Join a conversation room after confirming membership. */
  @SubscribeMessage('conversation.join')
  async joinConversation(@ConnectedSocket() client: Socket, @MessageBody() data: { conversationId: string }) {
    const userId = (client.data as any)?.userId;
    const conversationId = data?.conversationId;
    if (!userId || !conversationId) return { ok: false };
    const conv = await this.prisma.conversation.findUnique({ where: { id: conversationId }, include: { members: { include: { member: true } } } });
    if (!conv) return { ok: false };
    const isMember = conv.members.some((m: any) => m.member?.userId === userId);
    if (!isMember) return { ok: false };
    client.join(`conversation:${conversationId}`);
    return { ok: true };
  }

  /** Broadcast typing state to other members in a conversation. */
  @SubscribeMessage('conversation.typing')
  async typing(@ConnectedSocket() client: Socket, @MessageBody() data: { conversationId: string; typing: boolean; displayName?: string }) {
    const userId = (client.data as any)?.userId;
    const conversationId = data?.conversationId;
    if (!userId || !conversationId) return { ok: false };
    client.to(`conversation:${conversationId}`).emit('conversation.typing', {
      conversationId,
      userId,
      typing: !!data?.typing,
      displayName: data?.displayName || 'Someone',
    });
    return { ok: true };
  }

  emitToConversation(conversationId: string, event: string, payload: unknown) {
    this.server?.to(`conversation:${conversationId}`).emit(event, payload);
  }

  emitToUser(userId: string, event: string, payload: unknown) {
    this.server?.to(`user:${userId}`).emit(event, payload);
  }
}
