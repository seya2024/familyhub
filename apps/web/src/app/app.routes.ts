/**
 * FamilyHub - apps/web/src/app/app.routes.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { LoginPage } from './features/auth/login.page';
import { RegisterPage } from './features/auth/register.page';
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
  { path: 'login', component: LoginPage },
  { path: 'register', component: RegisterPage },
  { path: 'families', component: FamiliesPage, canActivate: [authGuard] },
  { path: 'families/:familyId', component: FamilyPage, canActivate: [authGuard] },
  { path: 'families/:familyId/members', component: MembersPage, canActivate: [authGuard] },
  { path: 'families/:familyId/tree', component: FamilyTreePage, canActivate: [authGuard] },
  { path: 'families/:familyId/albums', component: AlbumsPage, canActivate: [authGuard] },
  { path: 'families/:familyId/memories', component: MemoriesPage, canActivate: [authGuard] },
  { path: 'families/:familyId/events', component: EventsPage, canActivate: [authGuard] },
  { path: 'families/:familyId/messages', component: MessagingPage, canActivate: [authGuard] },
  { path: 'welcome', loadComponent: () => import('./features/auth/loading.page').then(m => m.LoadingPage), canActivate: [authGuard] },
  { path: 'chat', loadComponent: () => import('./features/messaging/chat.page').then(m => m.ChatPage), canActivate: [authGuard] },
  { path: 'notifications', component: NotificationsPage, canActivate: [authGuard] },
  { path: 'profile', component: ProfilePage, canActivate: [authGuard] },
  { path: 'admin', component: AdminPage, canActivate: [authGuard] },
  { path: 'admin/users', loadComponent: () => import('./features/admin/user-accounts.page').then(m => m.UserAccountsPage), canActivate: [authGuard] },
  { path: 'admin/system-config', loadComponent: () => import('./features/admin/system-config.page').then(m => m.SystemConfigPage), canActivate: [authGuard] },
  { path: 'admin/policies', loadComponent: () => import('./features/admin/policies.page').then(m => m.PoliciesPage), canActivate: [authGuard] },
  { path: '**', redirectTo: 'families' },
];
