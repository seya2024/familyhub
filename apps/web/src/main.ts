/**
 * FamilyHub - apps/web/src/main.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { authInterceptor } from './app/core/auth.interceptor';
import { successInterceptor } from './app/core/success.interceptor';
import { confirmInterceptor } from './app/core/confirm.interceptor';

bootstrapApplication(AppComponent, {
  providers: [provideRouter(routes), provideHttpClient(withInterceptors([confirmInterceptor, authInterceptor, successInterceptor]))],
}).catch((err) => console.error(err));
