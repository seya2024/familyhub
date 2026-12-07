/**
 * Public route decorator.
 *
 * Purpose:
 * - Marks an endpoint as publicly accessible (no JWT required).
 * - Used together with JwtAuthGuard, which skips auth when this metadata is present.
 */
import { SetMetadata } from '@nestjs/common';

/** Metadata key read by JwtAuthGuard to detect public endpoints. */
export const IS_PUBLIC_KEY = 'isPublic';

/** Apply to controller/method to bypass global JWT authentication. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
