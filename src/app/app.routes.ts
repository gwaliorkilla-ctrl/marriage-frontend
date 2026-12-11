import { Auth } from './features/auth/auth';
import { Routes } from '@angular/router';
import { guestGuard } from './core/guard/guest.gaurd';
import { authGuard } from './core/guard/auth.guard';
import { Dashboard } from './features/dashboard/dashboard';
import { MarriageRegistration } from './features/marriage-registration/marriage-registration';
import { ApplicationStatus } from './features/application-status/application-status';
import { ApplicantDetail } from './features/applicant-detail/applicant-detail';
import { ArmsRegistration } from './features/arms-registration/arms-registration';
import { ArmsStatus } from './features/arms-status/arms-status';
import { OfficersMaster } from './features/masters/officers/officers-master';
import { PoliceStationsMaster } from './features/masters/police-stations/police-stations-master';
import { TehsilsMaster } from './features/masters/tehsils/tehsils-master';
import { VillagesMaster } from './features/masters/villages/villages-master';
import { UsersMaster } from './features/masters/users/users-master';
import { DocumentsMaster } from './features/masters/documents/documents-master';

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
    path: 'arms-registration',
    component: ArmsRegistration,
    canActivate: [authGuard],
  },
  {
    path: 'arms-status',
    component: ArmsStatus,
    canActivate: [authGuard],
  },
  {
    path: 'masters/officers',
    component: OfficersMaster,
    canActivate: [authGuard],
  },
  {
    path: 'masters/police-stations',
    component: PoliceStationsMaster,
    canActivate: [authGuard],
  },
  {
    path: 'masters/tehsils',
    component: TehsilsMaster,
    canActivate: [authGuard],
  },
  {
    path: 'masters/villages',
    component: VillagesMaster,
    canActivate: [authGuard],
  },
  {
    path: 'masters/users',
    component: UsersMaster,
    canActivate: [authGuard],
  },
  {
    path: 'masters/documents',
    component: DocumentsMaster,
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
