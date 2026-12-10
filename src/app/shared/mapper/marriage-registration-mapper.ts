import { FormGroup } from '@angular/forms';

export function calculateAge(dobString: string, refDateString?: string): number {
  if (!dobString) return 0;
  const dob = new Date(dobString);
  const refDate = refDateString ? new Date(refDateString) : new Date();
  let age = refDate.getFullYear() - dob.getFullYear();
  const m = refDate.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && refDate.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 0 ? age : 0;
}

export function buildApplicantPayload(
  form: FormGroup,
  certificateCode: string,
  currentUser: string,
  checkedDocumentCodes: Set<string>,
  uncheckedDocumentCodes: Set<string>
) {
  const val = form.getRawValue();

  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const currentTime = `${hours}:${minutes}:${seconds}`;

  return {
    applicant: {
      id: {
        compCode: Number(val.computerCode) || 0,
        dateOfApplication: val.dateOfApplication || new Date().toISOString().substring(0, 10)
      },
      certificateCode: Number(certificateCode) || 0,
      dom: val.dateOfMarriage,
      pom: val.placeOfMarriage || '',
      challanNo: Number(val.challanNo) || 0,
      challanDate: val.challanDate || val.dateOfApplication,
      challanAmt: Number(val.challanAmount) || 0,
      districtCode: Number(val.districtName) || 0,
      samCentreCd: 0,
      groom: {
        name: val.groomName || '',
        fname: val.groomFatherName || '',
        dob: val.groomDob || val.dateOfApplication,
        age: calculateAge(val.groomDob, val.dateOfApplication),
        religion: val.groomReligion || '',
        caste: val.groomCaste || '',
        occupation: val.groomOccupation || '',
        nationality: val.groomNationality || 'Indian',
        presAddr: val.groomPresentAddress || '',
        prmtAddr: val.groomPermanentAddress || '',
        status: Number(val.groomMaritalStatus) || 0,
        rel: 'null',
        edu: val.groomEducation || '',
        ageAsonAppl: calculateAge(val.groomDob, val.dateOfApplication),
        consent: 'null',
        marrSno: val.groomMarriageSequence || 'प्रथम',
        nochild: Number(val.groomChildrenCount) || 0,
        status1: 'null',
        prmtDistrict: val.groomPermanentDistrict || '',
        affidavitName: val.groomAffidavitName || '',
        affidavitFname: val.groomAffidavitFName || '',
        affidavitDob: val.groomAffidavitDob || val.dateOfApplication,
        affidavitAge: calculateAge(val.groomAffidavitDob, val.dateOfApplication),
        affidavitReligion: val.groomAffidavitReligion || '',
        affidavitCast: val.groomAffidavitCaste || '',
        affidavitOccupation: val.groomAffidavitOccupation || '',
        affidavitPresAddr: val.groomAffidavitPresentAddress || '',
        affidavitPrmtAddr: val.groomAffidavitPermanentAddress || '',
        sdoReport: 'Not Received',
        sdoRepDt: val.dateOfApplication,
        spReport: 'Not Received',
        spRepDt: val.dateOfApplication,
        fnameH: val.groomFatherNameHindi || '',
        prmtAddrH: val.groomPermanentAddressHindi || ''
      },
      bride: {
        name: val.brideOldName || '',
        fname: val.brideFatherName || '',
        dob: val.brideDob || val.dateOfApplication,
        age: calculateAge(val.brideDob, val.dateOfApplication),
        religion: val.brideReligion || '',
        caste: val.brideCaste || '',
        nationality: 'Indian',
        occupation: val.brideOccupation || '',
        presAddr: val.bridePresentAddress || '',
        prmtAddr: val.bridePermanentAddress || '',
        status: val.brideMaritalStatus || '0',
        rel: 'null',
        edu: val.brideEducation || '',
        ageAsonAppl: calculateAge(val.brideDob, val.dateOfApplication),
        nameNew: val.brideNewName || '',
        consent: val.brideConsent || '',
        marrSno: 'प्रथम',
        nochild: 0,
        status1: 'null',
        prmtDistrict: val.bridePermanentDistrict || '',
        affidavitName: val.brideAffidavitName || '',
        affidavitFname: val.brideAffidavitFName || '',
        affidavitDob: val.brideAffidavitDob || val.dateOfApplication,
        affidavitAge: calculateAge(val.brideAffidavitDob, val.dateOfApplication),
        affidavitReligion: val.brideAffidavitReligion || '',
        affidavitCast: val.brideAffidavitCaste || '',
        affidavitOccupation: val.brideAffidavitOccupation || '',
        affidavitPresAddr: val.brideAffidavitPresentAddress || '',
        affidavitPrmtAddr: val.brideAffidavitPermanentAddress || '',
        sdoReport: 'Not Received',
        sdoRepDt: val.dateOfApplication,
        spReport: 'Not Received',
        spRepDt: val.dateOfApplication,
        fnameH: val.brideFatherNameHindi || '',
        prmtAddrH: val.bridePermanentAddressHindi || ''
      },
      priest: {
        name: val.priestName || '',
        fname: val.priestFatherName || '',
        age: Number(val.priestAge) || 0,
        presAddr: val.priestPresentAddress || '',
        prmtAddr: val.priestPermanentAddress || ''
      },
      markedToOfficerCode: Number(val.marriageOfficer) || 0,
      subdivisionCd: Number(val.subdivisionCd) || 0,
      dueDate: val.dueDate || val.dateOfApplication,
      status: 0,
      dispatchNo: 'null',
      dispatchDate: val.dateOfApplication,
      issuedOfficerCode: 0,
      statusReason: '',
      applCollectionDate: val.dateOfApplication,
      courtHearingDt: val.dateOfApplication,
      pageNo: 0,
      volumeNo: '',
      custom: 'null',
      pressRelDt: val.dateOfApplication,
      ambNocDt: val.dateOfApplication,
      othDistMoffDt: val.dateOfApplication,
      ambNocStatus: 'Pending',
      othDistMoffRep: 'null',
      placem: val.placeOfMarriage || '',
      mdate: val.dateOfApplication,
      mtime: currentTime,
      muser: currentUser
    },
    documentCodes: Array.from(checkedDocumentCodes),
    missingDocumentCodes: Array.from(uncheckedDocumentCodes),
    certificateCd: certificateCode,
    samCentreCd: '1'
  };
}