import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApplicantService } from '../../core/service/applicantService';
import { CertificateService } from '../../core/service/certificateService';
import { StatusApplService, StatusAppl } from '../../core/service/statusApplService';
import { CertificateDetail } from '../../shared/model/certificate';
import { Officer } from '../../shared/model/officer';
import { OfficerService } from '../../core/service/officerService';

@Component({
  selector: 'app-applicant-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './applicant-detail.html',
  styleUrls: ['./applicant-detail.css']
})
export class ApplicantDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private applicantService = inject(ApplicantService);
  private certificateService = inject(CertificateService);
  private officerService = inject(OfficerService);
  private statusApplService = inject(StatusApplService);
  private modal = signal<boolean>(false);
  officers = signal<Officer[]>([]);

  certificates = signal<CertificateDetail[]>([]);
  statuses = signal<StatusAppl[]>([]);
  loading = signal<boolean>(false);
  applicantData = signal<any | null>(null);
  applicantWholeData = signal<any | null>(null);

  detailForm: FormGroup = this.fb.group({
    compCode: [{ value: '', disabled: true }],
    year: [{ value: '', disabled: true }],
    applicationDate: [{ value: '', disabled: true }],
    certificateCode: [{ value: '', disabled: true }],
    groomName: [{ value: '', disabled: true }],
    groomAddress: [{ value: '', disabled: true }],
    brideName: [{ value: '', disabled: true }],
    brideAddress: [{ value: '', disabled: true }],
    dom: [{ value: '', disabled: true }],
    pom: [{ value: '', disabled: true }],
    groomSdoReport: [''],
    groomSdoRepDt: [''],
    groomSpReport: [''],
    groomSpRepDt: [''],
    brideSdoReport: [''],
    brideSdoRepDt: [''],
    brideSpReport: [''],
    brideSpRepDt: [''],
    ambNocStatus: [''],
    ambNocDt: [''],
    ambNocRemarks: [''],
    status: [''],
    statusReason: [''],
    dispatchNo: [''],
    dispatchDate: [''],
    issuingOfficerCode: [''],
    applCollectionDate: [''],
    pageNo: [''],
    volumeNo: ['']
  });

  // Check if groom is NRI based on nationality or affidavit nationality
  isGroomNri = computed(() => {
    const app = this.applicantData()?.applicant || this.applicantData();
    if (!app) return false;
    const gNat = (app.groom?.nationality || '').toLowerCase();
    const gAffNat = (app.groom?.affidavitNationality || '').toLowerCase();
    return gNat.includes('nri') || gAffNat.includes('nri');
  });

  ngOnInit(): void {
    this.certificateService.loadAllCertificates().subscribe({
      next: () => this.certificates.set(this.certificateService.certificatesCache()),
      error: (err) => console.error('Failed to load certificates', err)
    });

    this.statusApplService.getAllStatuses().subscribe({
      next: (data) => this.statuses.set(data),
      error: (err) => console.error('Failed to load application statuses', err)
    });

    const compCode = this.route.snapshot.paramMap.get('compCode');
    const year = this.route.snapshot.paramMap.get('year');
    this.fetchOfficers();
    if (compCode && year) {
      this.fetchDetail(compCode, year);
    }
  }

  fetchDetail(compCode: string, year: string): void {
    this.loading.set(true);
    this.applicantService.getApplicant(compCode, year).subscribe({
      next: (res: any) => {
        this.loading.set(false);
        if (res) {
          const app = res.applicant || res;
          this.applicantData.set(app);
          this.applicantWholeData.set(res);
          this.patchForm(app);
        }
      },
      error: (err) => {
        console.error('Error fetching applicant detail', err);
        this.loading.set(false);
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
        console.log('Fetched officers:', response);
        this.officers.set(response);
      },
      error: (err: any) => {
        console.error('Error fetching officers:', err);
        this.officers.set([]);
      }
    });
  }

  patchForm(app: any): void {
    this.detailForm.patchValue({
      compCode: app.id?.compCode || '',
      year: app.id?.dateOfApplication ? app.id.dateOfApplication.substring(0, 4) : '',
      applicationDate: app.id?.dateOfApplication || '',
      certificateCode: app.certificateCode || '',
      groomName: app.groom?.name || '',
      groomAddress: app.groom?.prmtAddr || app.groom?.presAddr || '',
      brideName: app.bride?.name || '',
      brideAddress: app.bride?.prmtAddr || app.bride?.presAddr || '',
      dom: app.dom || '',
      pom: app.pom || '',
      groomSdoReport: app.groom?.sdoReport ?? '',
      groomSdoRepDt: app.groom?.sdoRepDt || '',
      groomSpReport: app.groom?.spReport ?? '',
      groomSpRepDt: app.groom?.spRepDt || '',
      brideSdoReport: app.bride?.sdoReport ?? '',
      brideSdoRepDt: app.bride?.sdoRepDt || '',
      brideSpReport: app.bride?.spReport ?? '',
      brideSpRepDt: app.bride?.spRepDt || '',
      ambNocStatus: app.ambNocStatus || '',
      ambNocDt: app.ambNocDt || '',
      status: app.status ?? '',
      statusReason: app.statusReason || '',
      dispatchNo: app.dispatchNo || '',
      dispatchDate: app.dispatchDate || '',
      issuingOfficerCode: app.issuingOfficerCode ?? '',
      applCollectionDate: app.applCollectionDate || '',
      pageNo: app.pageNo || '',
      volumeNo: app.volumeNo || ''
    });
  }

  private extractCodeList(items: any[] | null | undefined): string[] {
    if (!Array.isArray(items)) return [];
    return items
      .map((item) => {
        if (typeof item === 'string' || typeof item === 'number') {
          return String(item);
        }
        return item?.id?.documentCd ?? item?.documentCd ?? item?.code ?? '';
      })
      .map((val) => String(val).trim())
      .filter((val) => val.length > 0);
  }

  private toNullableNumber(val: unknown): number | null {
    if (val === null || val === undefined || val === '') return null;
    const num = Number(val);
    return Number.isNaN(num) ? null : num;
  }

  buildPayload(): any {
    const rawValues = this.detailForm.getRawValue();
    const wholeData = this.applicantWholeData() || {};
    const existingApp = this.applicantData()?.applicant || this.applicantData() || {};

    const pageStr = String(rawValues.pageNo ?? '').trim();
    const volStr = String(rawValues.volumeNo ?? '').trim();
    const builtDispatchNo =
      pageStr || volStr ? `Pg ${pageStr} Vol ${volStr}`.trim() : (rawValues.dispatchNo || '');

    const applicantPayload = {
      ...existingApp,
      groom: {
        ...(existingApp.groom || {}),
        sdoReport: rawValues.groomSdoReport,
        sdoRepDt: rawValues.groomSdoRepDt,
        spReport: rawValues.groomSpReport,
        spRepDt: rawValues.groomSpRepDt
      },
      bride: {
        ...(existingApp.bride || {}),
        sdoReport: rawValues.brideSdoReport,
        sdoRepDt: rawValues.brideSdoRepDt,
        spReport: rawValues.brideSpReport,
        spRepDt: rawValues.brideSpRepDt
      },
      ambNocStatus: rawValues.ambNocStatus,
      ambNocDt: rawValues.ambNocDt,
      status: this.toNullableNumber(rawValues.status) ?? 0,
      statusReason: rawValues.statusReason,
      dispatchNo: builtDispatchNo,
      dispatchDate: rawValues.dispatchDate,
      issuingOfficerCode: this.toNullableNumber(rawValues.issuingOfficerCode),
      applCollectionDate: rawValues.applCollectionDate,
      pageNo: pageStr,
      volumeNo: volStr
    };

    return {
      ...wholeData,
      applicant: applicantPayload,
      documentCodes: this.extractCodeList(wholeData.documentCodes),
      missingDocumentCodes: this.extractCodeList(wholeData.missingDocumentCodes)
    };
  }

  onStatusUpdate(): void {
    this.modal.set(true);
  }

  onFinalStatusUpdate(): void {
    this.modal.set(false);
    const payload = this.buildPayload();
    const compCode = payload.applicant?.id?.compCode;
    const rawDate = String(payload.applicant?.id?.dateOfApplication ?? '');
    const year = rawDate.length >= 4 ? rawDate.substring(0, 4) : rawDate;

    console.log('Update payload:', JSON.stringify(payload, null, 2));

    this.applicantService.updateApplicant(compCode, year, payload).subscribe({
      next: (res) => {
        console.log('Final Status updated successfully', res);
        alert('Final Status updated successfully!');
        this.fetchDetail(compCode, year);
      },
      error: (err) => {
        console.error('Error updating final status', err);
        alert('Failed to update status. Check console/network logs.');
      }
    });
  }
}