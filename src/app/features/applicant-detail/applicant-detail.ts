import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApplicantService } from '../../core/service/applicantService';
import { CertificateService } from '../../core/service/certificateService';
import { StatusApplService, StatusAppl } from '../../core/service/statusApplService';
import { CertificateDetail } from '../../shared/model/certificate';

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
  private statusApplService = inject(StatusApplService);

  certificates = signal<CertificateDetail[]>([]);
  statuses = signal<StatusAppl[]>([]);
  loading = signal<boolean>(false);
  applicantData = signal<any | null>(null);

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
    brideSdoReport: [''],
    brideSdoRepDt: [''],
    ambNocStatus: [''],
    ambNocDt: [''],
    ambNocRemarks: ['']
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
          this.applicantData.set(res);
          this.patchForm(app);
        }
      },
      error: (err) => {
        console.error('Error fetching applicant detail', err);
        this.loading.set(false);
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
      groomSdoReport: app.groom?.status ?? app.groom?.sdoReport ?? '',
      groomSdoRepDt: app.groom?.sdoRepDt || '',
      brideSdoReport: app.bride?.status ?? app.bride?.sdoReport ?? '',
      brideSdoRepDt: app.bride?.sdoRepDt || '',
      ambNocStatus: app.ambNocStatus || '',
      ambNocDt: app.ambNocDt || ''
    });
  }

  onFinalStatusUpdate(): void {
    const rawValues = this.detailForm.getRawValue();
    const payload = {
      ...this.applicantData(),
      applicant: {
        ...(this.applicantData()?.applicant || this.applicantData()),
        groom: {
          ...(this.applicantData()?.applicant?.groom || this.applicantData()?.groom || {}),
          status: rawValues.groomSdoReport,
          sdoRepDt: rawValues.groomSdoRepDt
        },
        bride: {
          ...(this.applicantData()?.applicant?.bride || this.applicantData()?.bride || {}),
          status: rawValues.brideSdoReport,
          sdoRepDt: rawValues.brideSdoRepDt
        },
        ambNocStatus: rawValues.ambNocStatus,
        ambNocDt: rawValues.ambNocDt
      }
    };
    console.log('Final Status Update Payload:', payload);
    alert('Final Status updated successfully!');
  }
}