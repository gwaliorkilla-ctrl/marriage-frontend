import { Auth } from './features/auth/auth';
import { Routes } from '@angular/router';
import { guestGuard } from './core/guard/guest.gaurd';
import { authGuard } from './core/guard/auth.guard';
import { Dashboard } from './features/dashboard/dashboard';
import { MarriageRegistration } from './features/marriage-registration/marriage-registration';
export const routes: Routes = [
  {
    path: '',
    component: Auth,
    canActivate: [guestGuard],
  },
  {
    path: 'home',
    component: Dashboard,
    canActivate: [authGuard],
  },
  {
    path: 'apply/:code',
    component: MarriageRegistration,
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: '',
  },
];

