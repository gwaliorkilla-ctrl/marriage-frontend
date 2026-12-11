import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { ArmsApplicantService } from '../../core/service/armsApplicantService';
import { PoliceStationService } from '../../core/service/policeStationService';
import { ReportService, ReportRequest } from '../../core/service/reportService';
import {
  ApplicantArms,
  ARMS_REPORT_FLAG_OPTIONS,
  WEAPON_TYPE_OPTIONS
} from '../../shared/model/arms-applicant';
import { PoliceStation } from '../../shared/model/master-data';

@Component({
  selector: 'app-arms-status',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './arms-status.html',
  styleUrls: ['./arms-status.css']
})
export class ArmsStatus implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private armsService = inject(ArmsApplicantService);
  private policeStationService = inject(PoliceStationService);
  private reportService = inject(ReportService);

  policeStations = signal<PoliceStation[]>([]);
  weaponOptions = signal<string[]>([...WEAPON_TYPE_OPTIONS]);
  flagOptions = ARMS_REPORT_FLAG_OPTIONS;

  results = signal<ApplicantArms[]>([]);
  listInlineFilter = signal<string>('');
  loading = signal<boolean>(false);
  saving = signal<boolean>(false);
  selectedApplicant = signal<ApplicantArms | null>(null);
  isEditing = signal<boolean>(false);

  // Top Search Form (matches Image 2)
  searchForm: FormGroup = this.fb.group({
    name: [''],
    fatherName: [''],
    address: [''],
    fileNo: [''],
    compCode: [''],
    year: [''],
    filterByDate: [false],
    applicationDate: [this.todayYmd()]
  });

  // Detail & Status Update Form (matches Image 2)
  detailForm: FormGroup = this.fb.group({
    compCode: [{ value: '', disabled: true }],
    year: [{ value: '', disabled: true }],
    dateOfApplication: [{ value: '', disabled: true }],
    applicantName: ['', Validators.required],
    applicantFname: ['', Validators.required],
    applicantAddress: ['', Validators.required],
    psCd: [null],
    occupation: [''],
    weapon: [''],
    filenoNdalalis: [''],

    // Status panel
    sspFlag: [null],
    sdoFlag: [null],
    dmFlag: [null],
    govtFlag: [null],
    statusReason: [''],
    toAdmDispNo: [''],
    hasToAdmDispDt: [false],
    toAdmDispDt: [''],

    // SSP_REPORT_2 panel
    sspFlag2: [null],
    fromSspRef2: [''],
    hasFromSspDt2: [false],
    fromSspDt2: [''],
    toAdmDispNo2: [''],
    hasToAdmDispDt2: [false],
    toAdmDispDt2: [''],

    // Handover date
    hasHandoverDate: [false],
    applCollectionDate: ['']
  });

  filteredResults = computed(() => {
    const q = this.listInlineFilter().toLowerCase().trim();
    const list = this.results();
    if (!q) return list;
    return list.filter((item) => {
      const code = String(item.id?.compCode ?? '').toLowerCase();
      const name = (item.applicantName || '').toLowerCase();
      const fname = (item.applicantFname || '').toLowerCase();
      const fileNo = (item.filenoNdalalis || '').toLowerCase();
      return code.includes(q) || name.includes(q) || fname.includes(q) || fileNo.includes(q);
    });
  });

  ngOnInit(): void {
    this.loadPoliceStations();

    this.route.queryParamMap.subscribe((params) => {
      const compCode = params.get('compCode');
      const year = params.get('year');
      if (compCode && year) {
        this.searchForm.patchValue({ compCode, year });
        this.onSearch(true);
      } else {
        this.onSearch(false);
      }
    });
  }

  private todayYmd(): string {
    return new Date().toISOString().substring(0, 10);
  }

  private toYmdOrEmpty(val: unknown): string {
    if (!val) return '';
    return String(val).substring(0, 10);
  }

  private toNullableNumber(val: unknown): number | null {
    if (val === null || val === undefined || val === '') return null;
    const num = Number(val);
    return Number.isNaN(num) ? null : num;
  }

  loadPoliceStations(): void {
    this.policeStationService.getAllPoliceStations().subscribe({
      next: (res) => this.policeStations.set(res || []),
      error: (err) => console.error('Failed to load police stations', err)
    });
  }

  onSearch(autoSelectFirst = false): void {
    const val = this.searchForm.value;
    this.loading.set(true);

    this.armsService.filterApplicants({
      compCode: val.compCode,
      year: val.year,
      applicationDate: val.filterByDate ? val.applicationDate : null,
      name: val.name,
      fatherName: val.fatherName,
      address: val.address,
      fileNo: val.fileNo
    }).subscribe({
      next: (list) => {
        this.loading.set(false);
        this.results.set(list || []);
        if (autoSelectFirst && list && list.length > 0) {
          this.selectApplicant(list[0]);
        } else if (this.selectedApplicant()) {
          const current = this.selectedApplicant()!;
          const refreshed = (list || []).find(
            (x) => x.id?.compCode === current.id?.compCode && x.id?.dateOfApplication === current.id?.dateOfApplication
          );
          if (refreshed) {
            this.selectApplicant(refreshed);
          }
        }
      },
      error: (err) => {
        console.error('Error searching arms applicants:', err);
        this.loading.set(false);
        this.results.set([]);
      }
    });
  }

  onResetSearch(): void {
    this.searchForm.reset({
      name: '',
      fatherName: '',
      address: '',
      fileNo: '',
      compCode: '',
      year: '',
      filterByDate: false,
      applicationDate: this.todayYmd()
    });
    this.listInlineFilter.set('');
    this.onSearch(false);
  }

  selectApplicant(item: ApplicantArms): void {
    this.selectedApplicant.set(item);
    this.isEditing.set(true);

    if (item.weapon && !this.weaponOptions().includes(item.weapon)) {
      this.weaponOptions.update((list) => [item.weapon!, ...list]);
    }

    const toAdmDt = this.toYmdOrEmpty(item.toAdmDispDt);
    const fromSspDt2 = this.toYmdOrEmpty(item.fromSspDt2);
    const toAdmDt2 = this.toYmdOrEmpty(item.toAdmDispDt2);
    const handoverDt = this.toYmdOrEmpty(item.applCollectionDate);

    this.detailForm.patchValue({
      compCode: item.id?.compCode ?? '',
      year: item.id?.dateOfApplication ? item.id.dateOfApplication.substring(0, 4) : '',
      dateOfApplication: item.id?.dateOfApplication ?? '',
      applicantName: item.applicantName ?? '',
      applicantFname: item.applicantFname ?? '',
      applicantAddress: item.applicantAddress ?? '',
      psCd: item.psCd ?? null,
      occupation: item.occupation ?? '',
      weapon: item.weapon ?? '',
      filenoNdalalis: item.filenoNdalalis ?? '',

      sspFlag: item.sspFlag ?? null,
      sdoFlag: item.sdoFlag ?? null,
      dmFlag: item.dmFlag ?? null,
      govtFlag: item.govtFlag ?? null,
      statusReason: item.statusReason ?? '',
      toAdmDispNo: item.toAdmDispNo ?? '',
      hasToAdmDispDt: Boolean(toAdmDt),
      toAdmDispDt: toAdmDt || this.todayYmd(),

      sspFlag2: item.sspFlag2 ?? null,
      fromSspRef2: item.fromSspRef2 ?? '',
      hasFromSspDt2: Boolean(fromSspDt2),
      fromSspDt2: fromSspDt2 || this.todayYmd(),
      toAdmDispNo2: item.toAdmDispNo2 ?? '',
      hasToAdmDispDt2: Boolean(toAdmDt2),
      toAdmDispDt2: toAdmDt2 || this.todayYmd(),

      hasHandoverDate: Boolean(handoverDt),
      applCollectionDate: handoverDt || this.todayYmd()
    });
  }

  hasKnownFlag(val: number | null | undefined): boolean {
    if (val === null || val === undefined) return true;
    return this.flagOptions.some((opt) => opt.value === Number(val));
  }

  private buildUpdatePayload(existing: ApplicantArms): Partial<ApplicantArms> {
    const raw = this.detailForm.getRawValue();

    const handoverYmd = raw.hasHandoverDate && raw.applCollectionDate
      ? `${String(raw.applCollectionDate).substring(0, 10)}T00:00:00`
      : null;

    return {
      ...existing,
      applicantName: (raw.applicantName || '').trim(),
      applicantFname: (raw.applicantFname || '').trim(),
      applicantAddress: (raw.applicantAddress || '').trim(),
      psCd: this.toNullableNumber(raw.psCd),
      occupation: (raw.occupation || '').trim() || null,
      weapon: raw.weapon || null,
      filenoNdalalis: (raw.filenoNdalalis || '').trim() || null,

      sspFlag: this.toNullableNumber(raw.sspFlag),
      sdoFlag: this.toNullableNumber(raw.sdoFlag),
      dmFlag: this.toNullableNumber(raw.dmFlag),
      govtFlag: this.toNullableNumber(raw.govtFlag),
      statusReason: (raw.statusReason || '').trim() || null,
      toAdmDispNo: (raw.toAdmDispNo || '').trim() || null,
      toAdmDispDt: raw.hasToAdmDispDt && raw.toAdmDispDt ? String(raw.toAdmDispDt).substring(0, 10) : null,

      sspFlag2: this.toNullableNumber(raw.sspFlag2),
      fromSspRef2: (raw.fromSspRef2 || '').trim() || null,
      fromSspDt2: raw.hasFromSspDt2 && raw.fromSspDt2 ? String(raw.fromSspDt2).substring(0, 10) : null,
      toAdmDispNo2: (raw.toAdmDispNo2 || '').trim() || null,
      toAdmDispDt2: raw.hasToAdmDispDt2 && raw.toAdmDispDt2 ? String(raw.toAdmDispDt2).substring(0, 10) : null,

      applCollectionDate: handoverYmd
    };
  }

  onSave(): void {
    const existing = this.selectedApplicant();
    if (!existing) {
      alert('Please select an applicant from the list first.');
      return;
    }

    if (this.detailForm.invalid) {
      this.detailForm.markAllAsTouched();
      alert('Please fill in required fields (Applicant Name, Father Name, Address).');
      return;
    }

    const compCode = existing.id.compCode;
    const year = existing.id.dateOfApplication.substring(0, 4);
    const payload = this.buildUpdatePayload(existing);

    this.saving.set(true);
    this.armsService.updateApplicant(compCode, year, payload).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.selectedApplicant.set(updated);
        this.results.update((list) =>
          list.map((item) =>
            item.id.compCode === updated.id.compCode &&
            item.id.dateOfApplication === updated.id.dateOfApplication
              ? updated
              : item
          )
        );
        this.selectApplicant(updated);
        alert('Arms Application Status Updated Successfully!');
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Failed to update arms status:', err);
        alert('Failed to update Arms status. Check console/server logs.');
      }
    });
  }

  onAdd(): void {
    this.router.navigate(['/arms-registration']);
  }

  onEdit(): void {
    if (!this.selectedApplicant()) {
      alert('Please select an applicant from the list.');
      return;
    }
    this.isEditing.set(true);
    const el = document.querySelector('[formcontrolname="sspFlag"]') as HTMLElement | null;
    el?.focus();
  }

  onDelete(): void {
    const existing = this.selectedApplicant();
    if (!existing) {
      alert('Please select an applicant to delete.');
      return;
    }
    const compCode = existing.id.compCode;
    const year = existing.id.dateOfApplication.substring(0, 4);

    if (window.confirm(`Delete Arms application ${compCode} (${year}) — ${existing.applicantName}?`)) {
      this.armsService.deleteApplicant(compCode, year).subscribe({
        next: () => {
          alert('Arms Application Deleted Successfully!');
          this.results.update((list) =>
            list.filter(
              (item) =>
                !(item.id.compCode === compCode && item.id.dateOfApplication === existing.id.dateOfApplication)
            )
          );
          this.clearDetailSelection();
        },
        error: (err) => {
          console.error('Error deleting arms applicant:', err);
          alert('Failed to delete Arms application.');
        }
      });
    }
  }

  onCancel(): void {
    const existing = this.selectedApplicant();
    if (existing) {
      this.selectApplicant(existing);
    } else {
      this.clearDetailSelection();
    }
  }

  private clearDetailSelection(): void {
    this.selectedApplicant.set(null);
    this.isEditing.set(false);
    this.detailForm.reset({
      compCode: '',
      year: '',
      dateOfApplication: '',
      applicantName: '',
      applicantFname: '',
      applicantAddress: '',
      psCd: null,
      occupation: '',
      weapon: '',
      filenoNdalalis: '',
      sspFlag: null,
      sdoFlag: null,
      dmFlag: null,
      govtFlag: null,
      statusReason: '',
      toAdmDispNo: '',
      hasToAdmDispDt: false,
      toAdmDispDt: this.todayYmd(),
      sspFlag2: null,
      fromSspRef2: '',
      hasFromSspDt2: false,
      fromSspDt2: this.todayYmd(),
      toAdmDispNo2: '',
      hasToAdmDispDt2: false,
      toAdmDispDt2: this.todayYmd(),
      hasHandoverDate: false,
      applCollectionDate: this.todayYmd()
    });
  }

  onPrintReport(reportName: string): void {
    const existing = this.selectedApplicant();
    if (!existing) {
      alert('Please select an applicant first.');
      return;
    }
    const compCode = String(existing.id.compCode);
    const year = existing.id.dateOfApplication.substring(0, 4);

    const payload: ReportRequest = {
      reportName,
      parameters: {
        comp_code: compCode,
        year
      }
    };

    this.reportService.downloadReport(payload).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${reportName.replace(/\s+/g, '-')}-${compCode}-${year}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => {
        window.print();
      }
    });
  }

  onExit(): void {
    this.router.navigate(['/home']);
  }
}
