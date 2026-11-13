export interface Officer {
  officerCode: string;
  officerName: string;
  desigCode: string;
  currentYn: string;
  department: string;
  samCentreCd: string;
  priority: number | null;
  fromDate: string | null;
  toDate: string | null;
  appRecvd: number | null;
  appDisposed: number | null;
  appRejected: number | null;
  pendingDueDateCross: number | null;
  pendingDueDateNotCross: number | null;
  mdate: string | null;
  mtime: string | null;
  muser: string | null;
}