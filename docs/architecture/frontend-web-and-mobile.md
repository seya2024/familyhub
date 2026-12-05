# FamilyHub — Frontend Architecture (Angular Web) + Mobile Deferred Note

- **Document:** FE-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04

## 1. Scope
**Current:** Angular web application (`apps/web`). **Deferred:** React Native + Expo mobile (`apps/mobile`) after backend+web are finished. API and contracts remain mobile-ready.

## 2. Angular Web Architecture
### 2.1 Stack
- Angular (latest stable), TypeScript strict, standalone components.
- Angular Router (lazy-loaded features), Reactive Forms, HttpClient, interceptors.
- RxJS for async streams; Angular Signals for local/UI state.
- Tailwind CSS (or documented Angular-compatible design system) with design tokens.
- Socket.IO client for realtime.

### 2.2 Folder Structure
```text
apps/web/src/app/
  core/
    auth/            (auth.service, token store, guards-ux, session)
    http/            (api-client, interceptors, error-mapper)
    realtime/        (socket.service)
    layout/          (shell, nav, header)
    config/
  shared/
    ui/              (button, card, modal, avatar, form-field, empty-state, skeleton)
    pipes/
    directives/
    utils/
  features/
    auth/            (login, register, verify, forgot/reset)
    families/        (family list/create/switch/settings)
    members/         (members, invitations, approvals)
    feed/            (timeline, post composer, post detail)
    media/           (gallery, uploader)
    albums/
    memories/
    events/          (calendar, event detail/form, rsvp)
    messaging/       (conversation list/thread)
    notifications/
    profile/
    admin/
  app.routes.ts
  app.config.ts
```

### 2.3 Routing (lazy)
- `/auth/*` (public)
- `/families` (select/create)
- `/families/:familyId` shell with child routes: `feed`, `members`, `albums`, `memories`, `events`, `messages`, `notifications`, `settings`
- `/profile`
- `/admin` (platform admin guard UX)
- Route guards: UX convenience only (`canActivate` checks session/role hint). Backend enforces real authZ.

### 2.4 State/Data
- **Server state:** feature data services returning Observables; cache with shareReplay/signals where appropriate; invalidation on mutations.
- **UI state:** Signals.
- **Global state:** Auth/session store (signal), active family context (signal).
- **Forms:** Reactive Forms + validators; server errors mapped to fields.

### 2.5 API Integration
- Typed API client generated/handwritten from OpenAPI contracts in `packages/api-contracts`.
- Interceptors:
  - `authInterceptor`: attach access token.
  - `refreshInterceptor`: on 401 (non-auth endpoint), single-flight refresh then retry.
  - `errorInterceptor`: map standard error envelope to UI errors/toasts.
  - `correlationInterceptor`: add `X-Request-Id`.

### 2.6 Auth Token Handling (Web)
- Access token: in-memory only.
- Refresh token: HttpOnly Secure SameSite cookie set by backend; CSRF token for refresh/logout.
- On reload: call `/auth/refresh`/`/auth/me` bootstrap sequence.

### 2.7 UX/Design
- Design tokens (CSS variables/Tailwind config): Primary #1565C0, Secondary #009688, Background #F8FAFC, Surface #FFFFFF, Text #263238, Muted #64748B, Border #E2E8F0, Success/Warning/Danger as specified.
- Light/dark theme via CSS variables.
- Reusable components, skeletons, empty/error states, confirmation dialogs.
- Accessibility: labels, keyboard nav, focus states, ARIA for dialogs/menus, contrast.

### 2.8 Performance
- Lazy routes, standalone components, OnPush change detection.
- Image lazy loading, responsive thumbnails.
- Paginated/infinite lists (cursor).
- Avoid large client-side bundles; track Core Web Vitals.

## 3. Mobile (React Native + Expo) — Deferred
Mobile is deferred by user decision. When resumed:
- Same NestJS API/OpenAPI contracts; no backend fork.
- Expo Router, TanStack Query, Zustand, RHF+Zod, SecureStore for tokens, Expo Notifications.
- Same domain flows and authZ rules; mobile-specific concerns: offline cache, deep links, push permissions, image/video picker/camera.
- Add `apps/mobile` and shared `packages/api-contracts`/`packages/validation` reuse.

## 4. Contract Sharing
`packages/api-contracts` (OpenAPI/types), `packages/shared-types`, `packages/validation` (Zod schemas where usable) are framework-independent and will be consumed by Angular now and mobile later.
