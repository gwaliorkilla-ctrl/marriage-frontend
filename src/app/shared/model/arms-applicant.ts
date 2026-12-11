export interface ApplicantArmsId {
  compCode: number;
  dateOfApplication: string;
}

export interface ApplicantArms {
  id: ApplicantArmsId;
  certificateCode: number;
  applicantName: string;
  applicantFname: string;
  applicantAddress: string;
  sexCode: string;
  villageCode: number | null;
  tehsilCode: number | null;
  districtCode: number | null;
  markedToOfficerCode?: number | null;
  dueDate?: string | null;
  status?: number | null;
  dispatchNo?: string | null;
  dispatchDate?: string | null;
  issuedOfficerCode?: number | null;
  statusReason?: string | null;
  applCollectionDate?: string | null;
  psCd: number | null;
  occupation?: string | null;
  weapon?: string | null;
  occupationCatg?: string | null;
  weaponCd?: string | null;
  sspFlag?: number | null;
  sdoFlag?: number | null;
  dmFlag?: number | null;
  govtFlag?: number | null;
  toAdmDispNo?: string | null;
  toAdmDispDt?: string | null;
  samCentreCd?: number | null;
  fromSspDt?: string | null;
  sspFlag2?: number | null;
  toAdmDispNo2?: string | null;
  toAdmDispDt2?: string | null;
  fromSspDt2?: string | null;
  fromSspRef2?: string | null;
  formRcptNo?: string | null;
  formRcptDt?: string | null;
  remarks2?: string | null;
  filenoNdalalis?: string | null;
  armsLicenseNo?: string | null;
  armsLicenseValidity?: string | null;
  ammunitionQty?: string | null;
  armsLicenseArea?: string | null;
  armscd?: number | null;
  newVillcd?: number | null;
  mdate?: string | null;
  mtime?: string | null;
  muser?: string | null;
}

export interface ArmsValidationErrorItem {
  controlName: string;
  label: string;
  reason: string;
}

export const ARMS_FIELD_META: Record<string, { label: string }> = {
  computerCode: { label: 'Comp. Code' },
  year: { label: 'Year' },
  dateOfApplication: { label: 'Application Date' },
  applicantName: { label: 'Applicant Name (आवेदक का नाम)' },
  applicantFname: { label: 'Father / Husband Name (पिता / पति का नाम)' },
  applicantAddress: { label: 'Correspondence Address (पत्राचार का पता)' },
  sexCode: { label: 'Gender (पुरुष / महिला)' },
  filenoNdalalis: { label: 'NDAL ALIS File No.' },
  weapon: { label: 'Weapon Type (शस्त्र का प्रकार)' },
  tehsilCode: { label: 'Tehsil (तहसील)' },
  villageCode: { label: 'Village (ग्राम)' },
  psCd: { label: 'Police Station (पुलिस स्टेशन)' }
};

export const WEAPON_TYPE_OPTIONS: string[] = [
  'SHOTGUNS DBBL SBBL DBML SBML',
  'PISTOL / REVOLVER',
  'RIFLE',
  'NPB RIFLE',
  'NPB PISTOL / REVOLVER',
  '12 BORE GUN',
  'AIR GUN',
  'OTHER'
];

export const ARMS_REPORT_FLAG_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: 'Recommended' },
  { value: 2, label: 'Not Recommended' },
  { value: 3, label: 'Not Received' },
  { value: 4, label: 'Received' },
  { value: 5, label: 'Positive' },
  { value: 6, label: 'Negative' }
];
