/**
 * FamilyHub - apps/backend/src/common/auth/public.decorator.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { SetMetadata } from '@nestjs/common';
/** export const definition. */
export const IS_PUBLIC_KEY = 'isPublic';
/** export const definition. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
