/**
 * FamilyHub - apps/web/src/app/app.routes.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { policyAcceptGuard } from './core/policy.guard';
import { LoginPage } from './features/auth/login.page';
import { RegisterPage } from './features/auth/register.page';
import { ConfirmEmailPage } from './features/auth/confirm-email.page';
import { InviteAcceptPage } from './features/invitations/invite-accept.page';
import { FamiliesPage } from './features/families/families.page';
import { FamilyPage } from './features/families/family.page';
import { MembersPage } from './features/members/members.page';
import { AlbumsPage } from './features/albums/albums.page';
import { MemoriesPage } from './features/memories/memories.page';
import { EventsPage } from './features/events/events.page';
import { MessagingPage } from './features/messaging/messaging.page';
import { NotificationsPage } from './features/notifications/notifications.page';
import { ProfilePage } from './features/profile/profile.page';
import { AdminPage } from './features/admin/admin.page';
import { FamilyTreePage } from './features/families/family-tree.page';

/** export const definition. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'invite/:token', component: InviteAcceptPage },
  { path: 'login', component: LoginPage },
  { path: 'register', component: RegisterPage },
  { path: 'confirm-email', component: ConfirmEmailPage },
  { path: 'families', component: FamiliesPage, canActivate: [authGuard, policyAcceptGuard] },
  { path: 'families/:familyId', component: FamilyPage, canActivate: [authGuard, policyAcceptGuard] },
  { path: 'families/:familyId/members', component: MembersPage, canActivate: [authGuard, policyAcceptGuard] },
  { path: 'families/:familyId/tree', component: FamilyTreePage, canActivate: [authGuard, policyAcceptGuard] },
  { path: 'families/:familyId/albums', component: AlbumsPage, canActivate: [authGuard, policyAcceptGuard] },
  { path: 'families/:familyId/memories', component: MemoriesPage, canActivate: [authGuard, policyAcceptGuard] },
  { path: 'families/:familyId/events', component: EventsPage, canActivate: [authGuard, policyAcceptGuard] },
  { path: 'families/:familyId/messages', component: MessagingPage, canActivate: [authGuard, policyAcceptGuard] },
  { path: 'families/:familyId/subscription', loadComponent: () => import('./features/subscriptions/family-subscription.page').then(m => m.FamilySubscriptionPage), canActivate: [authGuard, policyAcceptGuard] },
  { path: 'welcome', loadComponent: () => import('./features/auth/loading.page').then(m => m.LoadingPage), canActivate: [authGuard, policyAcceptGuard] },
  { path: 'chat', loadComponent: () => import('./features/messaging/chat.page').then(m => m.ChatPage), canActivate: [authGuard, policyAcceptGuard] },
  { path: 'notifications', component: NotificationsPage, canActivate: [authGuard, policyAcceptGuard] },
  { path: 'profile', component: ProfilePage, canActivate: [authGuard, policyAcceptGuard] },
  { path: 'admin', component: AdminPage, canActivate: [authGuard, policyAcceptGuard] },
  { path: 'admin/users', loadComponent: () => import('./features/admin/user-accounts.page').then(m => m.UserAccountsPage), canActivate: [authGuard, policyAcceptGuard] },
  { path: 'admin/system-config', loadComponent: () => import('./features/admin/system-config.page').then(m => m.SystemConfigPage), canActivate: [authGuard, policyAcceptGuard] },
  { path: 'policies', loadComponent: () => import('./features/admin/policies.page').then(m => m.PoliciesPage) },
  { path: 'policies/accept', loadComponent: () => import('./features/auth/policy-accept.page').then(m => m.PolicyAcceptPage), canActivate: [authGuard] },
  { path: 'admin/subscriptions', loadComponent: () => import('./features/admin/subscriptions-admin.page').then(m => m.SubscriptionsAdminPage), canActivate: [authGuard, policyAcceptGuard] },
  { path: 'admin/policies', loadComponent: () => import('./features/admin/policies.page').then(m => m.PoliciesPage), canActivate: [authGuard, policyAcceptGuard] },
  { path: '**', redirectTo: 'families' },
];
