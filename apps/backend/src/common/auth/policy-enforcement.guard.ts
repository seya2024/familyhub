import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './public.decorator';
import { PoliciesService } from '../../modules/policies/policies.service';

const ALLOW_PREFIXES = [
  '/api/v1/auth',
  '/api/v1/policies',
  '/api/v1/users/me/policy-status',
  '/api/v1/users/me/policy-acceptances',
  '/api/v1/users/me', // allow profile/privacy/account access
  '/api/v1/notifications',
  '/api/v1/health',
];

@Injectable()
export class PolicyEnforcementGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly policies: PoliciesService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;
    const req = context.switchToHttp().getRequest();
    const url = String(req?.originalUrl || req?.url || '');
    if (ALLOW_PREFIXES.some(p => url.startsWith(p))) return true;
    const user = req?.user;
    if (!user?.userId) return true; // auth guard handles unauthenticated
    const status = await this.policies.status(user.userId);
    if (status.complete) return true;
    throw new ForbiddenException({ message: 'Required policy acceptance is pending.', code: 'POLICY_ACCEPTANCE_REQUIRED', outstanding: status.outstanding });
  }
}
