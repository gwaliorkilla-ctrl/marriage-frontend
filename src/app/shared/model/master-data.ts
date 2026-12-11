export interface PoliceStation {
  psCode: number;
  statecd: string | null;
  distcd: string | null;
  pscd: string | null;
  psNa: string | null;
  psHindi: string | null;
  oic1: number | null;
  oic2: number | null;
  oic3: number | null;
  mdate?: string | null;
  mtime?: string | null;
  muser?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  appRecvd?: number | null;
  appDisposed?: number | null;
  appRejected?: number | null;
  pendingDueDateCross?: number | null;
  pendingDueDateNotCross?: number | null;
  sdmDesc?: string | null;
  subDivCd?: number | null;
}

export interface Tehsil {
  tehsilCode: number;
  stateCode: number | null;
  districtCode: number;
  tehsilName: string | null;
  tehsilHqName: string | null;
  noofvillages: number | null;
  noofpanchayats: number | null;
}

export interface Village {
  villageCode: number;
  stateCode: number | null;
  districtCode: number | null;
  tehsilCode: number | null;
  villageName: string | null;
}

export interface AppUser {
  username: string;
  pass?: string;
  mdate?: string | null;
  mtime?: string | null;
  muser?: string | null;
  mwindow?: string | null;
  noLogged?: number | null;
}

export interface DocumentMasterItem {
  documentCode: string;
  documentDesc: string;
  mdate?: string | null;
  mtime?: string | null;
  muser?: string | null;
}
