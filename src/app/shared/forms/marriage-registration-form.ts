import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormGroup,
  Validators
} from '@angular/forms';
import { MARRIAGE_FIELD_META, ValidationErrorItem } from '../model/marriage-applicant';
import { calculateAge } from '../mapper/marriage-registration-mapper';

export function createMarriageRegistrationForm(fb: FormBuilder): FormGroup {
  return fb.group({
    computerCode: [''],
    year: [new Date().getFullYear().toString(), [Validators.required, Validators.pattern(/^\d{4}$/)]],
    districtName: [1723, Validators.required],
    dateOfApplication: [new Date().toISOString().substring(0, 10), Validators.required],
    dueDate: [{ value: new Date(Date.now() + 30 * 864e5).toISOString().substring(0, 10), disabled: true }],
    dateOfMarriage: ['', Validators.required],
    placeOfMarriage: ['', Validators.required],
    marriageOfficer: [0, [Validators.required, Validators.min(1)]],
    subdivisionCd: [0, Validators.required],

    // Groom Details
    groomName: ['', [Validators.required, Validators.minLength(2)]],
    groomFatherName: ['', Validators.required],
    groomFatherNameHindi: ['', Validators.required],
    groomDob: ['', Validators.required],
    groomAge: [{ value: 0, disabled: true }],
    groomReligion: ['', Validators.required],
    groomCaste: ['', Validators.required],
    groomNationality: ['Indian', Validators.required],
    groomMarriageSequence: ['प्रथम', Validators.required],
    groomChildrenCount: [0, [Validators.required, Validators.min(0)]],
    groomOccupation: ['', Validators.required],
    groomPermanentAddress: ['', Validators.required],
    groomPermanentAddressHindi: ['', Validators.required],
    groomPresentAddress: ['', Validators.required],
    groomPermanentDistrict: ['', Validators.required],
    groomMaritalStatus: [0, Validators.required],
    groomEducation: ['', Validators.required],

    groomAffidavitName: [''],
    groomAffidavitFName: [''],
    groomAffidavitOccupation: [''],
    groomAffidavitDob: [''],
    groomAffidavitAge: [{ value: 0, disabled: true }],
    groomAffidavitPermanentAddress: [''],
    groomAffidavitPresentAddress: [''],
    groomAffidavitReligion: [''],
    groomAffidavitCaste: [''],

    // Bride Details
    brideOldName: ['', [Validators.required, Validators.minLength(2)]],
    brideNewName: [''],
    brideFatherName: ['', Validators.required],
    brideFatherNameHindi: ['', Validators.required],
    brideDob: ['', Validators.required],
    brideAge: [{ value: 0, disabled: true }],
    brideReligion: ['', Validators.required],
    brideCaste: ['', Validators.required],
    brideNationality: ['Indian', Validators.required],
    brideOccupation: ['', Validators.required],
    bridePermanentAddress: ['', Validators.required],
    bridePermanentAddressHindi: ['', Validators.required],
    bridePresentAddress: ['', Validators.required],
    brideMaritalStatus: ['0', Validators.required],
    brideEducation: ['', Validators.required],
    brideConsent: ['माता पिता एवं परिवार', Validators.required],
    bridePermanentDistrict: ['', Validators.required],

    // Bride Affidavit Details
    brideAffidavitName: [''],
    brideAffidavitFName: [''],
    brideAffidavitOccupation: [''],
    brideAffidavitDob: [''],
    brideAffidavitAge: [{ value: 0, disabled: true }],
    brideAffidavitPermanentAddress: [''],
    brideAffidavitPresentAddress: [''],
    brideAffidavitReligion: [''],
    brideAffidavitCaste: [''],

    // Priest & Challan
    priestName: ['', Validators.required],
    priestFatherName: [''],
    priestAge: [18, [Validators.required, Validators.min(18)]],
    priestPresentAddress: ['', Validators.required],
    priestPermanentAddress: [''],
    challanNo: [0, [Validators.required, Validators.min(1)]],
    challanDate: ['', Validators.required],
    challanAmount: [0, [Validators.required, Validators.min(1)]]
  });
}

export function syncPriestValidators(form: FormGroup, certCode: string): void {
  const priestNameCtrl = form.get('priestName');
  const priestAgeCtrl = form.get('priestAge');
  const priestAddrCtrl = form.get('priestPresentAddress');

  if (certCode === '10') {
    priestNameCtrl?.setValidators([Validators.required]);
    priestAgeCtrl?.setValidators([Validators.required, Validators.min(18)]);
    priestAddrCtrl?.setValidators([Validators.required]);
  } else {
    priestNameCtrl?.clearValidators();
    priestAgeCtrl?.setValidators([Validators.min(18)]);
    priestAddrCtrl?.clearValidators();
  }

  priestNameCtrl?.updateValueAndValidity({ emitEvent: false });
  priestAgeCtrl?.updateValueAndValidity({ emitEvent: false });
  priestAddrCtrl?.updateValueAndValidity({ emitEvent: false });
}

export function resetRegistrationFormValues(form: FormGroup): void {
  form.patchValue({
    computerCode: '',
    dateOfApplication: new Date().toISOString().substring(0, 10),
    dueDate: new Date(Date.now() + 30 * 864e5).toISOString().substring(0, 10),
    dateOfMarriage: '',
    placeOfMarriage: '',
    marriageOfficer: 0,
    subdivisionCd: 0,

    groomName: '',
    groomFatherName: '',
    groomFatherNameHindi: '',
    groomDob: '',
    groomAge: 0,
    groomReligion: '',
    groomCaste: '',
    groomOccupation: '',
    groomPermanentAddress: '',
    groomPermanentAddressHindi: '',
    groomPresentAddress: '',
    groomPermanentDistrict: '',
    groomMaritalStatus: 0,
    groomMarriageSequence: 'प्रथम',
    groomChildrenCount: 0,
    groomEducation: '',

    groomAffidavitName: '',
    groomAffidavitFName: '',
    groomAffidavitOccupation: '',
    groomAffidavitDob: '',
    groomAffidavitAge: 0,
    groomAffidavitPermanentAddress: '',
    groomAffidavitPresentAddress: '',
    groomAffidavitReligion: '',
    groomAffidavitCaste: '',

    brideOldName: '',
    brideNewName: '',
    brideFatherName: '',
    brideFatherNameHindi: '',
    brideDob: '',
    brideAge: 0,
    brideReligion: '',
    brideCaste: '',
    brideOccupation: '',
    bridePermanentAddress: '',
    bridePermanentAddressHindi: '',
    bridePresentAddress: '',
    brideMaritalStatus: '0',
    brideEducation: '',
    brideConsent: 'माता पिता एवं परिवार',
    bridePermanentDistrict: '',

    brideAffidavitName: '',
    brideAffidavitFName: '',
    brideAffidavitOccupation: '',
    brideAffidavitDob: '',
    brideAffidavitAge: 0,
    brideAffidavitPermanentAddress: '',
    brideAffidavitPresentAddress: '',
    brideAffidavitReligion: '',
    brideAffidavitCaste: '',

    priestName: '',
    priestFatherName: '',
    priestAge: 18,
    priestPresentAddress: '',
    priestPermanentAddress: '',
    challanNo: 0,
    challanDate: '',
    challanAmount: 0
  }, { emitEvent: false });
}

export function patchApplicantIntoForm(form: FormGroup, app: any): void {
  const groom = app.groom || {};
  const bride = app.bride || {};
  const priest = app.priest || {};

  form.patchValue({
    computerCode: app.id?.compCode || '',
    districtName: app.districtCode || 1723,
    dateOfApplication: app.id?.dateOfApplication || '',
    dueDate: app.dueDate || '',
    dateOfMarriage: app.dom || '',
    placeOfMarriage: app.pom || '',
    marriageOfficer: app.markedToOfficerCode || 0,
    subdivisionCd: app.subdivisionCd || 0,

    groomName: groom.name || '',
    groomFatherName: groom.fname || '',
    groomFatherNameHindi: groom.fnameH || '',
    groomDob: groom.dob || '',
    groomReligion: groom.religion || '',
    groomCaste: groom.caste || '',
    groomOccupation: groom.occupation || '',
    groomPermanentAddress: groom.prmtAddr || '',
    groomPermanentAddressHindi: groom.prmtAddrH || '',
    groomPresentAddress: groom.presAddr || '',
    groomPermanentDistrict: groom.prmtDistrict || '',
    groomMaritalStatus: groom.status || 0,
    groomMarriageSequence: groom.marrSno || 'प्रथम',
    groomChildrenCount: groom.nochild || 0,
    groomEducation: groom.edu || '',
    groomAffidavitName: groom.affidavitName || '',
    groomAffidavitFName: groom.affidavitFname || '',
    groomAffidavitOccupation: groom.affidavitOccupation || '',
    groomAffidavitDob: groom.affidavitDob || '',
    groomAffidavitAge: groom.affidavitAge || 0,
    groomAffidavitPermanentAddress: groom.affidavitPrmtAddr || '',
    groomAffidavitPresentAddress: groom.affidavitPresAddr || '',
    groomAffidavitReligion: groom.affidavitReligion || '',
    groomAffidavitCaste: groom.affidavitCast || '',

    brideOldName: bride.name || '',
    brideNewName: bride.nameNew || '',
    brideFatherName: bride.fname || '',
    brideFatherNameHindi: bride.fnameH || '',
    brideDob: bride.dob || '',
    brideReligion: bride.religion || '',
    brideCaste: bride.caste || '',
    brideOccupation: bride.occupation || '',
    bridePermanentAddress: bride.prmtAddr || '',
    bridePermanentAddressHindi: bride.prmtAddrH || '',
    bridePresentAddress: bride.presAddr || '',
    brideMaritalStatus: bride.status || '0',
    brideEducation: bride.edu || '',
    brideConsent: bride.consent || '',
    bridePermanentDistrict: bride.prmtDistrict || '',
    brideAffidavitName: bride.affidavitName || '',
    brideAffidavitFName: bride.affidavitFname || '',
    brideAffidavitOccupation: bride.affidavitOccupation || '',
    brideAffidavitDob: bride.affidavitDob || '',
    brideAffidavitAge: bride.affidavitAge || 0,
    brideAffidavitPermanentAddress: bride.affidavitPrmtAddr || '',
    brideAffidavitPresentAddress: bride.affidavitPresAddr || '',
    brideAffidavitReligion: bride.affidavitReligion || '',
    brideAffidavitCaste: bride.affidavitCast || '',

    priestName: priest?.name || '',
    priestFatherName: priest?.fname || '',
    priestAge: priest?.age || 18,
    priestPresentAddress: priest?.presAddr || '',
    priestPermanentAddress: priest?.prmtAddr || '',
    challanNo: app.challanNo || 0,
    challanDate: app.challanDate || '',
    challanAmount: app.challanAmt || 0
  }, { emitEvent: false });

  const appDate = app.id?.dateOfApplication;
  if (groom.dob) {
    form.get('groomAge')?.setValue(calculateAge(groom.dob, appDate), { emitEvent: false });
  }
  if (bride.dob) {
    form.get('brideAge')?.setValue(calculateAge(bride.dob, appDate), { emitEvent: false });
  }
  if (bride.affidavitDob) {
    form.get('brideAffidavitAge')?.setValue(calculateAge(bride.affidavitDob, appDate), { emitEvent: false });
  }
}

export function getInvalidFields(
  control: AbstractControl,
  path = ''
): ValidationErrorItem[] {
  const invalidFields: ValidationErrorItem[] = [];

  if (control instanceof FormGroup) {
    for (const key of Object.keys(control.controls)) {
      const child = control.get(key);
      if (!child) continue;
      const nextPath = path ? `${path}.${key}` : key;
      invalidFields.push(...getInvalidFields(child, nextPath));
    }
    return invalidFields;
  }

  if (control instanceof FormArray) {
    control.controls.forEach((child, index) => {
      const nextPath = `${path}[${index}]`;
      invalidFields.push(...getInvalidFields(child, nextPath));
    });
    return invalidFields;
  }

  if (control.invalid && control.enabled) {
    const leafKey = path.split('.').pop()?.replace(/\[\d+\]$/, '') || path;
    const meta = MARRIAGE_FIELD_META[leafKey];
    const label =
      meta?.label ||
      leafKey.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());

    const errors = control.errors || {};
    let reason = 'Invalid value';
    if (errors['required']) {
      reason = 'Required';
    } else if (errors['minlength']) {
      reason = `At least ${errors['minlength'].requiredLength} characters`;
    } else if (errors['maxlength']) {
      reason = `At most ${errors['maxlength'].requiredLength} characters`;
    } else if (errors['min']) {
      reason = `Minimum is ${errors['min'].min}`;
    } else if (errors['max']) {
      reason = `Maximum is ${errors['max'].max}`;
    } else if (errors['pattern']) {
      reason = 'Invalid format';
    }

    invalidFields.push({
      controlName: leafKey,
      label,
      reason,
      tab: meta?.tab
    });
  }

  return invalidFields;
}