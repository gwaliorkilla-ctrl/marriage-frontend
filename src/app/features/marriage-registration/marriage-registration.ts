import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  FormArray,
  AbstractControl,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BsDatepickerModule } from 'ngx-bootstrap/datepicker';
import { DocumentService } from '../../core/service/documentService';
import { ApplicantService } from '../../core/service/applicantService';
import { AuthService } from '../../core/service/authService';
import { DocumentCategory, DocumentResponse } from '../../shared/model/document-category';
import { forkJoin, of, debounceTime, distinctUntilChanged } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { CertificateService } from '../../core/service/certificateService';
import { CertificateDetail } from '../../shared/model/certificate';
import { OfficerService } from '../../core/service/officerService';
import { SubdivisionService } from '../../core/service/subdivisionService';
import { Officer } from '../../shared/model/officer';
import { ReportRequest, ReportService } from '../../core/service/reportService';
import { SubDivision } from '../../shared/model/subdivision';

export interface ValidationErrorItem {
  controlName: string;
  label: string;
  reason: string;
  tab?: number;
}

@Component({
  selector: 'app-marriage-registration',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, BsDatepickerModule],
  templateUrl: './marriage-registration.html',
  styleUrls: ['./marriage-registration.css']
})
export class MarriageRegistration implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  loading = signal<boolean>(true);
  private certificateService = inject(CertificateService);
  private officerService = inject(OfficerService);
  private subdivisionService = inject(SubdivisionService);
  officers = signal<Officer[]>([]);
  subdivisions = signal<SubDivision[]>([]);
  certificates = signal<CertificateDetail[]>([]);
  private documentService = inject(DocumentService);
  private applicantService = inject(ApplicantService);
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);
  private reportService = inject(ReportService);

  currentCertificateCode = signal<string>('');
  requiredDocuments = signal<DocumentCategory[]>([]);
  documentsLoading = signal<boolean>(false);
  activeTab = signal<number>(0);
  isExistingRecord = signal<boolean>(false);
  checkedDocumentCodes = signal<Set<string>>(new Set());
  uncheckedDocumentCodes = signal<Set<string>>(new Set());

  hasComputerCode = signal<boolean>(false);
  modal = signal<boolean>(false);
  validationErrors = signal<ValidationErrorItem[]>([]);

  private readonly fieldMeta: Record<string, { label: string; tab?: number }> = {
    computerCode: { label: 'Computer Code' },
    year: { label: 'Year' },
    districtName: { label: 'District Name' },
    dateOfApplication: { label: 'Date Of Application' },
    dueDate: { label: 'Due Date' },
    dateOfMarriage: { label: 'Date Of Marriage' },
    placeOfMarriage: { label: 'Place Of Marriage' },
    marriageOfficer: { label: 'Marriage Officer' },
    subdivisionCd: { label: 'Subdivision', tab: 0 },

    groomName: { label: 'Groom Name', tab: 0 },
    groomFatherName: { label: "Groom's Father Name", tab: 0 },
    groomFatherNameHindi: { label: 'Groom Father Name in Hindi', tab: 0 },
    groomDob: { label: 'Groom Date Of Birth', tab: 0 },
    groomAge: { label: 'Groom Age', tab: 0 },
    groomReligion: { label: 'Groom Religion', tab: 0 },
    groomCaste: { label: 'Groom Caste', tab: 0 },
    groomNationality: { label: 'Groom Nationality', tab: 0 },
    groomMarriageSequence: { label: 'Groom Marriage Sequence', tab: 0 },
    groomChildrenCount: { label: 'Groom No. Of Children', tab: 0 },
    groomOccupation: { label: 'Groom Occupation', tab: 0 },
    groomPermanentAddress: { label: 'Groom Permanent Address', tab: 0 },
    groomPermanentAddressHindi: { label: 'Groom Permanent Address (Hindi)', tab: 0 },
    groomPresentAddress: { label: 'Groom Present Address', tab: 0 },
    groomPermanentDistrict: { label: 'Groom Permanent District', tab: 0 },
    groomMaritalStatus: { label: 'Groom Marital Status', tab: 0 },
    groomEducation: { label: 'Groom Education', tab: 0 },

    brideOldName: { label: 'Bride Name (OLD)', tab: 1 },
    brideNewName: { label: 'Bride Name (NEW)', tab: 1 },
    brideFatherName: { label: "Bride's Father Name", tab: 1 },
    brideDob: { label: 'Bride Date Of Birth', tab: 1 },
    brideAge: { label: 'Bride Age', tab: 1 },
    brideReligion: { label: 'Bride Religion', tab: 1 },
    brideCaste: { label: 'Bride Caste', tab: 1 },
    brideNationality: { label: 'Bride Nationality', tab: 1 },
    brideOccupation: { label: 'Bride Occupation', tab: 1 },
    bridePermanentAddress: { label: 'Bride Permanent Address', tab: 1 },
    bridePresentAddress: { label: 'Bride Present Address', tab: 1 },
    brideMaritalStatus: { label: 'Bride Marital Status', tab: 1 },
    brideEducation: { label: 'Bride Education', tab: 1 },
    brideConsent: { label: 'Consent for Bride', tab: 1 },
    bridePermanentDistrict: { label: 'Bride Permanent District', tab: 1 },

    priestName: { label: 'Priest Name', tab: 2 },
    priestFatherName: { label: "Priest's Father Name", tab: 2 },
    priestAge: { label: 'Priest Age', tab: 2 },
    priestPresentAddress: { label: 'Priest Present Address', tab: 2 },
    priestPermanentAddress: { label: 'Priest Permanent Address', tab: 2 },
    challanNo: { label: 'Challan No', tab: 2 },
    challanDate: { label: 'Challan Date', tab: 2 },
    challanAmount: { label: 'Challan Amount', tab: 2 }
  };

  currentCertificate = computed(() => {
    const code = this.currentCertificateCode();
    return this.certificateService.getCertificateByCode(code);
  });

  groupedDocuments = computed(() => {
    const docs = this.requiredDocuments();
    const map = new Map<string, DocumentCategory[]>();

    for (const doc of docs) {
      const categoryHeadline = doc.documentCategoryDesc || 'General Documents';
      if (!map.has(categoryHeadline)) {
        map.set(categoryHeadline, []);
      }
      map.get(categoryHeadline)!.push(doc);
    }
    return Array.from(map.entries());
  });

  registrationForm: FormGroup = this.fb.group({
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
    groomFatherNameHindi: [''],
    groomDob: ['', Validators.required],
    groomAge: [{ value: 0, disabled: true }],
    groomReligion: ['', Validators.required],
    groomCaste: ['', Validators.required],
    groomNationality: ['Indian', Validators.required],
    groomMarriageSequence: ['प्रथम', Validators.required],
    groomChildrenCount: [0, [Validators.required, Validators.min(0)]],
    groomOccupation: ['', Validators.required],
    groomPermanentAddress: ['', Validators.required],
    groomPermanentAddressHindi: [''],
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
    brideDob: ['', Validators.required],
    brideAge: [{ value: 0, disabled: true }],
    brideReligion: ['', Validators.required],
    brideCaste: ['', Validators.required],
    brideNationality: ['Indian', Validators.required],
    brideOccupation: ['', Validators.required],
    bridePermanentAddress: ['', Validators.required],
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

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const code = params.get('code');
      if (code) {
        this.onClearForm();

        this.currentCertificateCode.set(code);
        this.syncPriestValidators(code);
        this.fetchRequiredDocuments(code);
        this.fetchOfficers();
        this.fetchSubdivisions();
        this.certificateService.loadAllCertificates().subscribe(() => {
          this.certificates.set(this.certificateService.certificatesCache());
          this.loading.set(false);
        });
      }
    });

    this.registrationForm.get('computerCode')?.valueChanges.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe(compCode => {
      const isNotEmpty = compCode !== null && compCode !== '' && compCode !== 0;
      this.hasComputerCode.set(isNotEmpty);

      if (!isNotEmpty) {
        this.onClearForm();
      } else {
        const year = this.registrationForm.get('year')?.value || new Date().getFullYear().toString();
        this.fetchApplicantDetails(compCode, year);
      }
    });

    this.registrationForm.get('year')?.valueChanges.subscribe(year => {
      const compCode = this.registrationForm.get('computerCode')?.value;
      if (compCode) {
        this.fetchApplicantDetails(compCode, year);
      }
    });

    this.registrationForm.get('groomDob')?.valueChanges.subscribe(dob => {
      const appDate = this.registrationForm.get('dateOfApplication')?.value;
      this.registrationForm.get('groomAge')?.setValue(this.calculateAge(dob, appDate), { emitEvent: false });
    });

    this.registrationForm.get('groomAffidavitDob')?.valueChanges.subscribe(dob => {
      const appDate = this.registrationForm.get('dateOfApplication')?.value;
      this.registrationForm.get('groomAffidavitAge')?.setValue(this.calculateAge(dob, appDate), { emitEvent: false });
    });

    this.registrationForm.get('brideDob')?.valueChanges.subscribe(dob => {
      const appDate = this.registrationForm.get('dateOfApplication')?.value;
      this.registrationForm.get('brideAge')?.setValue(this.calculateAge(dob, appDate), { emitEvent: false });
    });

    this.registrationForm.get('brideAffidavitDob')?.valueChanges.subscribe(dob => {
      const appDate = this.registrationForm.get('dateOfApplication')?.value;
      this.registrationForm.get('brideAffidavitAge')?.setValue(this.calculateAge(dob, appDate), { emitEvent: false });
    });

    this.registrationForm.get('dateOfApplication')?.valueChanges.subscribe(appDate => {
      const groomDob = this.registrationForm.get('groomDob')?.value;
      const brideDob = this.registrationForm.get('brideDob')?.value;
      const groomAffidavitDob = this.registrationForm.get('groomAffidavitDob')?.value;
      const brideAffidavitDob = this.registrationForm.get('brideAffidavitDob')?.value;

      if (groomDob) {
        this.registrationForm.get('groomAge')?.setValue(this.calculateAge(groomDob, appDate), { emitEvent: false });
      }
      if (brideDob) {
        this.registrationForm.get('brideAge')?.setValue(this.calculateAge(brideDob, appDate), { emitEvent: false });
      }
      if (groomAffidavitDob) {
        this.registrationForm.get('groomAffidavitAge')?.setValue(this.calculateAge(groomAffidavitDob, appDate), { emitEvent: false });
      }
      if (brideAffidavitDob) {
        this.registrationForm.get('brideAffidavitAge')?.setValue(this.calculateAge(brideAffidavitDob, appDate), { emitEvent: false });
      }
    });
  }

  private syncPriestValidators(certCode: string): void {
    const priestNameCtrl = this.registrationForm.get('priestName');
    const priestAgeCtrl = this.registrationForm.get('priestAge');
    const priestAddrCtrl = this.registrationForm.get('priestPresentAddress');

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

  onClearForm(): void {
    this.isExistingRecord.set(false);
    this.checkedDocumentCodes.set(new Set());
    this.hasComputerCode.set(false);
    this.validationErrors.set([]);

    this.registrationForm.patchValue({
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
      brideDob: '',
      brideAge: 0,
      brideReligion: '',
      brideCaste: '',
      brideOccupation: '',
      bridePermanentAddress: '',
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

  fetchApplicantDetails(compCode: string | number, year: string): void {
    this.applicantService.getApplicant(compCode.toString(), year).subscribe({
      next: (res) => {
        if (!res) return;

        if (res.applicant.certificateCode !== Number(this.currentCertificateCode())) {
          this.onClearForm();
          alert(`The applicant with computer code ${compCode} is registered under a different certificate type. Please select the correct certificate type to view or edit this record.`);
          return;
        }

        const app = res.applicant || res;
        if (app) {
          this.isExistingRecord.set(true);
          this.validationErrors.set([]);
          this.patchApplicantForm(app, res.documentCodes);
        }
      },
      error: (err) => {
        console.error('Error fetching applicant:', err);
        this.isExistingRecord.set(false);
      }
    });
  }

  private patchApplicantForm(app: any, documentCodes?: any[]): void {
    const groom = app.groom || {};
    const bride = app.bride || {};
    const priest = app.priest || {};

    this.registrationForm.patchValue({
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
      brideDob: bride.dob || '',
      brideReligion: bride.religion || '',
      brideCaste: bride.caste || '',
      brideOccupation: bride.occupation || '',
      bridePermanentAddress: bride.prmtAddr || '',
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
      this.registrationForm.get('groomAge')?.setValue(this.calculateAge(groom.dob, appDate), { emitEvent: false });
    }
    if (bride.dob) {
      this.registrationForm.get('brideAge')?.setValue(this.calculateAge(bride.dob, appDate), { emitEvent: false });
    }
    if (bride.affidavitDob) {
      this.registrationForm.get('brideAffidavitAge')?.setValue(this.calculateAge(bride.affidavitDob, appDate), { emitEvent: false });
    }

    if (documentCodes && Array.isArray(documentCodes)) {
      const extractedCodes = documentCodes.map((d: any) => d.id?.documentCd || d).filter(Boolean);
      this.checkedDocumentCodes.set(new Set(extractedCodes));
    }
    this.hasComputerCode.set(true);
  }

  onDocumentToggle(documentCode: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    const currentSet = new Set(this.checkedDocumentCodes());
    if (isChecked) {
      currentSet.add(documentCode);
    } else {
      currentSet.delete(documentCode);
    }
    this.checkedDocumentCodes.set(currentSet);
  }

  isDocumentChecked(documentCode: string): boolean {
    return this.checkedDocumentCodes().has(documentCode);
  }

  fetchRequiredDocuments(code: string): void {
    this.documentsLoading.set(true);
    this.documentService.getDocumentCategories(code).subscribe({
      next: (docs) => {
        if (!docs || docs.length === 0) {
          this.requiredDocuments.set([]);
          this.documentsLoading.set(false);
          return;
        }

        const detailRequests = docs.map(doc =>
          this.documentService.getDocumentDescription(doc.id.documentCode).pipe(
            map(responseObj => ({ ...doc, documentDesc: responseObj })),
            catchError(() => of({
              ...doc,
              documentDesc: {
                documentCode: doc.id.documentCode,
                documentDesc: 'Document description unavailable',
                mdate: '', mtime: '', muser: ''
              } as DocumentResponse
            }))
          )
        );

        forkJoin(detailRequests).subscribe({
          next: (detailedDocs) => {
            this.requiredDocuments.set(detailedDocs);
            this.documentsLoading.set(false);
          },
          error: () => {
            this.requiredDocuments.set(docs);
            this.documentsLoading.set(false);
          }
        });
      },
      error: (err) => {
        console.error('Failed to fetch required documents', err);
        this.documentsLoading.set(false);
      }
    });
  }

  fetchOfficers(): void {
    this.officerService.getOfficers().subscribe({
      next: (response: Officer[] | any[]) => {
        if (!response || response.length === 0) {
          this.officers.set([]);
          return;
        }
        this.officers.set(response);
      },
      error: (err: any) => {
        console.error('Error fetching officers:', err);
        this.officers.set([]);
      }
    });
  }

  fetchSubdivisions(): void {
    this.subdivisionService.getSubdivisions().subscribe({
      next: (response: SubDivision[] | any[]) => {
        if (!response || response.length === 0) {
          this.subdivisions.set([]);
          return;
        }
        this.subdivisions.set(response);
      },
      error: (err: any) => {
        console.error('Error fetching subdivisions:', err);
        this.subdivisions.set([]);
      }
    });
  }

  private calculateAge(dobString: string, refDateString?: string): number {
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

  private setUncheckedDocumentCodes(): void {
    this.uncheckedDocumentCodes.set(
      new Set(
        this.requiredDocuments()
          .filter(doc => !this.checkedDocumentCodes().has(doc.id.documentCode))
          .map(doc => doc.id.documentCode)
      )
    );
  }

  private buildPayload() {
    const val = this.registrationForm.getRawValue();

    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const currentTime = `${hours}:${minutes}:${seconds}`;

    const currentUser = this.authService.currentUser()?.username || 'admin';
    this.setUncheckedDocumentCodes();

    return {
      applicant: {
        id: {
          compCode: Number(val.computerCode) || 0,
          dateOfApplication: val.dateOfApplication || new Date().toISOString().substring(0, 10)
        },
        certificateCode: Number(this.currentCertificateCode()) || 0,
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
          age: this.calculateAge(val.groomDob, val.dateOfApplication),
          religion: val.groomReligion || '',
          caste: val.groomCaste || '',
          occupation: val.groomOccupation || '',
          nationality: val.groomNationality || 'Indian',
          presAddr: val.groomPresentAddress || '',
          prmtAddr: val.groomPermanentAddress || '',
          status: Number(val.groomMaritalStatus) || 0,
          rel: 'null',
          edu: val.groomEducation || '',
          ageAsonAppl: this.calculateAge(val.groomDob, val.dateOfApplication),
          consent: 'null',
          marrSno: val.groomMarriageSequence || 'प्रथम',
          nochild: Number(val.groomChildrenCount) || 0,
          status1: 'null',
          prmtDistrict: val.groomPermanentDistrict || '',
          affidavitName: val.groomAffidavitName || '',
          affidavitFname: val.groomAffidavitFName || '',
          affidavitDob: val.groomAffidavitDob || val.dateOfApplication,
          affidavitAge: this.calculateAge(val.groomAffidavitDob, val.dateOfApplication),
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
          age: this.calculateAge(val.brideDob, val.dateOfApplication),
          religion: val.brideReligion || '',
          caste: val.brideCaste || '',
          nationality: 'Indian',
          occupation: val.brideOccupation || '',
          presAddr: val.bridePresentAddress || '',
          prmtAddr: val.bridePermanentAddress || '',
          status: val.brideMaritalStatus || '0',
          rel: 'null',
          edu: val.brideEducation || '',
          ageAsonAppl: this.calculateAge(val.brideDob, val.dateOfApplication),
          nameNew: val.brideNewName || '',
          consent: val.brideConsent || '',
          marrSno: 'प्रथम',
          nochild: 0,
          status1: 'null',
          prmtDistrict: val.bridePermanentDistrict || '',
          affidavitName: val.brideAffidavitName || '',
          affidavitFname: val.brideAffidavitFName || '',
          affidavitDob: val.brideAffidavitDob || val.dateOfApplication,
          affidavitAge: this.calculateAge(val.brideAffidavitDob, val.dateOfApplication),
          affidavitReligion: val.brideAffidavitReligion || '',
          affidavitCast: val.brideAffidavitCaste || '',
          affidavitOccupation: val.brideAffidavitOccupation || '',
          affidavitPresAddr: val.brideAffidavitPresentAddress || '',
          affidavitPrmtAddr: val.brideAffidavitPermanentAddress || '',
          sdoReport: 'Not Received',
          sdoRepDt: val.dateOfApplication,
          spReport: 'Not Received',
          spRepDt: val.dateOfApplication,
          fnameH: 'null',
          prmtAddrH: 'null'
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
        statusReason: 'null',
        applCollectionDate: val.dateOfApplication,
        courtHearingDt: val.dateOfApplication,
        pageNo: 0,
        volumeNo: 'null',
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
      documentCodes: Array.from(this.checkedDocumentCodes()),
      missingDocumentCodes: Array.from(this.uncheckedDocumentCodes()),
      certificateCd: this.currentCertificateCode(),
      samCentreCd: '1'
    };
  }

  private getInvalidFields(
    control: AbstractControl = this.registrationForm,
    path = ''
  ): ValidationErrorItem[] {
    const invalidFields: ValidationErrorItem[] = [];

    if (control instanceof FormGroup) {
      for (const key of Object.keys(control.controls)) {
        const child = control.get(key);
        if (!child) continue;
        const nextPath = path ? `${path}.${key}` : key;
        invalidFields.push(...this.getInvalidFields(child, nextPath));
      }
      return invalidFields;
    }

    if (control instanceof FormArray) {
      control.controls.forEach((child, index) => {
        const nextPath = `${path}[${index}]`;
        invalidFields.push(...this.getInvalidFields(child, nextPath));
      });
      return invalidFields;
    }

    if (control.invalid && control.enabled) {
      const leafKey = path.split('.').pop()?.replace(/\[\d+\]$/, '') || path;
      const meta = this.fieldMeta[leafKey];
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

  private showInlineValidationErrors(): void {
    this.registrationForm.markAllAsTouched();
    const invalidFields = this.getInvalidFields();
    this.validationErrors.set(invalidFields);

    const firstTabWithError = invalidFields.find(item => item.tab !== undefined)?.tab;
    if (firstTabWithError !== undefined && this.activeTab() !== firstTabWithError) {
      this.activeTab.set(firstTabWithError);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  focusField(item: ValidationErrorItem): void {
    if (item.tab !== undefined && this.activeTab() !== item.tab) {
      this.activeTab.set(item.tab);
    }

    setTimeout(() => {
      const el = document.querySelector(
        `[formcontrolname="${item.controlName}"]`
      ) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
    }, 50);
  }

  onAdd(): void {
    if (this.registrationForm.valid) {
      this.validationErrors.set([]);
      const payload = this.buildPayload();
      this.applicantService.addApplicant(payload).subscribe({
        next: (res) => {
          if (!res) return;
          alert('Applicant Added Successfully!');
          const app = res.applicant || res;
          if (app) {
            this.isExistingRecord.set(true);
            this.patchApplicantForm(app, res.documentCodes);
          }
        },
        error: (err) => console.error('Error adding applicant:', err)
      });
    } else {
      this.showInlineValidationErrors();
    }
  }

  onSave(): void {
    if (this.registrationForm.valid) {
      this.validationErrors.set([]);
      const val = this.registrationForm.getRawValue();
      const compCode = val.computerCode;
      const year = val.year || new Date().getFullYear().toString();
      const payload = this.buildPayload();

      this.applicantService.updateApplicant(compCode, year, payload).subscribe({
        next: () => alert('Applicant Updated Successfully!'),
        error: (err) => console.error('Error updating applicant:', err)
      });
    } else {
      this.showInlineValidationErrors();
    }
  }

  onDelete(): void {
    const val = this.registrationForm.getRawValue();
    const compCode = val.computerCode;
    const year = val.year || new Date().getFullYear().toString();

    if (!compCode) {
      alert('Please specify a Computer Code to delete.');
      return;
    }

    const confirmed = window.confirm(`Are you sure you want to delete applicant with Computer Code: ${compCode}?`);
    if (confirmed) {
      this.applicantService.deleteApplicant(compCode, year).subscribe({
        next: () => {
          alert('Applicant Deleted Successfully!');
          this.onClearForm();
        },
        error: (err) => console.error('Error deleting applicant:', err)
      });
    }
  }

  setTab(index: number): void {
    this.activeTab.set(index);
  }

  onPrintReceipt(): void {
    window.print();
  }

  onExit(): void {
    this.router.navigate(['/dashboard']);
  }

  applyForCertificate(code: string): void {
    this.router.navigate(['/apply', code]);
  }

  onPrintDocument(reportName: string): void {
    const payload: ReportRequest = {
      reportName: reportName,
      parameters: {
        comp_code: this.registrationForm.get('computerCode')?.value || '',
        year: this.registrationForm.get('year')?.value || new Date().getFullYear().toString()
      }
    };

    this.reportService.downloadReport(payload).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${reportName.replace(/\s+/g, '-')}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        console.error('Download failed', err);
      }
    });
  }
}