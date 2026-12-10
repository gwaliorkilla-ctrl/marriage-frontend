import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BsDatepickerModule } from 'ngx-bootstrap/datepicker';
import { forkJoin, of, debounceTime, distinctUntilChanged } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { DocumentService } from '../../core/service/documentService';
import { ApplicantService } from '../../core/service/applicantService';
import { AuthService } from '../../core/service/authService';
import { DocumentCategory, DocumentResponse } from '../../shared/model/document-category';
import { CertificateService } from '../../core/service/certificateService';
import { CertificateDetail } from '../../shared/model/certificate';
import { OfficerService } from '../../core/service/officerService';
import { SubdivisionService } from '../../core/service/subdivisionService';
import { Officer } from '../../shared/model/officer';
import { ReportRequest, ReportService } from '../../core/service/reportService';
import { SubDivision } from '../../shared/model/subdivision';

import { ValidationErrorItem } from '../../shared/model/marriage-applicant';
import {buildApplicantPayload, calculateAge } from '../../shared/mapper/marriage-registration-mapper';
import {createMarriageRegistrationForm,
  getInvalidFields,
  patchApplicantIntoForm,
  resetRegistrationFormValues,
  syncPriestValidators} from '../../shared/forms/marriage-registration-form';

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
  private certificateService = inject(CertificateService);
  private officerService = inject(OfficerService);
  private subdivisionService = inject(SubdivisionService);
  private documentService = inject(DocumentService);
  private applicantService = inject(ApplicantService);
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);
  private reportService = inject(ReportService);

  loading = signal<boolean>(true);
  officers = signal<Officer[]>([]);
  subdivisions = signal<SubDivision[]>([]);
  certificates = signal<CertificateDetail[]>([]);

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

  registrationForm: FormGroup = createMarriageRegistrationForm(this.fb);

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const code = params.get('code');
      if (code) {
        this.onClearForm();

        this.currentCertificateCode.set(code);
        syncPriestValidators(this.registrationForm, code);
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
      this.registrationForm.get('groomAge')?.setValue(calculateAge(dob, appDate), { emitEvent: false });
    });

    this.registrationForm.get('groomAffidavitDob')?.valueChanges.subscribe(dob => {
      const appDate = this.registrationForm.get('dateOfApplication')?.value;
      this.registrationForm.get('groomAffidavitAge')?.setValue(calculateAge(dob, appDate), { emitEvent: false });
    });

    this.registrationForm.get('brideDob')?.valueChanges.subscribe(dob => {
      const appDate = this.registrationForm.get('dateOfApplication')?.value;
      this.registrationForm.get('brideAge')?.setValue(calculateAge(dob, appDate), { emitEvent: false });
    });

    this.registrationForm.get('brideAffidavitDob')?.valueChanges.subscribe(dob => {
      const appDate = this.registrationForm.get('dateOfApplication')?.value;
      this.registrationForm.get('brideAffidavitAge')?.setValue(calculateAge(dob, appDate), { emitEvent: false });
    });

    this.registrationForm.get('dateOfApplication')?.valueChanges.subscribe(appDate => {
      const groomDob = this.registrationForm.get('groomDob')?.value;
      const brideDob = this.registrationForm.get('brideDob')?.value;
      const groomAffidavitDob = this.registrationForm.get('groomAffidavitDob')?.value;
      const brideAffidavitDob = this.registrationForm.get('brideAffidavitDob')?.value;

      if (groomDob) {
        this.registrationForm.get('groomAge')?.setValue(calculateAge(groomDob, appDate), { emitEvent: false });
      }
      if (brideDob) {
        this.registrationForm.get('brideAge')?.setValue(calculateAge(brideDob, appDate), { emitEvent: false });
      }
      if (groomAffidavitDob) {
        this.registrationForm.get('groomAffidavitAge')?.setValue(calculateAge(groomAffidavitDob, appDate), { emitEvent: false });
      }
      if (brideAffidavitDob) {
        this.registrationForm.get('brideAffidavitAge')?.setValue(calculateAge(brideAffidavitDob, appDate), { emitEvent: false });
      }
    });
  }

  onClearForm(): void {
    this.isExistingRecord.set(false);
    this.checkedDocumentCodes.set(new Set());
    this.hasComputerCode.set(false);
    this.validationErrors.set([]);
    resetRegistrationFormValues(this.registrationForm);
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
    patchApplicantIntoForm(this.registrationForm, app);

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
    const currentUser = this.authService.currentUser()?.username || 'admin';
    this.setUncheckedDocumentCodes();

    return buildApplicantPayload(
      this.registrationForm,
      this.currentCertificateCode(),
      currentUser,
      this.checkedDocumentCodes(),
      this.uncheckedDocumentCodes()
    );
  }

  private showInlineValidationErrors(): void {
    this.registrationForm.markAllAsTouched();
    const invalidFields = getInvalidFields(this.registrationForm);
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
      console.log('Payload for update:', payload);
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