import { Auth } from './features/auth/auth';
import { Routes } from '@angular/router';
import { guestGuard } from './core/guard/guest.gaurd';
import { authGuard } from './core/guard/auth.guard';
import { Dashboard } from './features/dashboard/dashboard';
import { MarriageRegistration } from './features/marriage-registration/marriage-registration';
import { ApplicationStatus } from './features/application-status/application-status';
import { ApplicantDetail } from './features/applicant-detail/applicant-detail';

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
    path: 'status',
    component: ApplicationStatus,
    canActivate: [authGuard],
  },
  {
    path: 'apply/:code',
    component: MarriageRegistration,
    canActivate: [authGuard],
  },
  {
    path: 'detail/:compCode/:year',
    component: ApplicantDetail,
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: '',
  },
];

