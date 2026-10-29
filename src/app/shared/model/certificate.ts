export interface CertificateDetail {
  certificateCode: string;
  certificateDesc: string;      // Kruti Dev Hindi text
  certificateDescE: string;     // English description
  disposalDays: number;
  depttServiceCharge: number;
  outputDocument: string;
  fromDate: string;
  toDate: string;
  appRecvd: number;
  appDisposed: number;
  appRejected: number;
  pendingDueDateCross: number;
  pendingDueDateNotCross: number;
  noApplSold: number;
  mdate: string;
  mtime: string;
  muser: string;
}