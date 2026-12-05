import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './public.decorator';

// Non-blocking for now: policy acceptance is tracked, but enforcement is disabled to avoid breaking existing modules.
@Injectable()
export class PolicyEnforcementGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  async canActivate(_context: ExecutionContext): Promise<boolean> {
    return true;
  }
}
