import { CanActivateFn } from '@angular/router';

// Temporarily non-blocking to avoid breaking existing flows while policy module is stabilized.
export const policyAcceptGuard: CanActivateFn = () => true;
