import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BsDatepickerModule } from 'ngx-bootstrap/datepicker';
import { debounceTime, distinctUntilChanged } from 'rxjs';

import { ArmsApplicantService } from '../../core/service/armsApplicantService';
import { TehsilService } from '../../core/service/tehsilService';
import { VillageService } from '../../core/service/villageService';
import { PoliceStationService } from '../../core/service/policeStationService';
import { ReportService, ReportRequest } from '../../core/service/reportService';
import {
  ApplicantArms,
  ARMS_FIELD_META,
  ArmsValidationErrorItem,
  WEAPON_TYPE_OPTIONS
} from '../../shared/model/arms-applicant';
import { PoliceStation, Tehsil, Village } from '../../shared/model/master-data';

@Component({
  selector: 'app-arms-registration',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, BsDatepickerModule],
  templateUrl: './arms-registration.html',
  styleUrls: ['./arms-registration.css']
})
export class ArmsRegistration implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private armsService = inject(ArmsApplicantService);
  private tehsilService = inject(TehsilService);
  private villageService = inject(VillageService);
  private policeStationService = inject(PoliceStationService);
  private reportService = inject(ReportService);

  tehsils = signal<Tehsil[]>([]);
  villages = signal<Village[]>([]);
  policeStations = signal<PoliceStation[]>([]);
  weaponOptions = signal<string[]>([...WEAPON_TYPE_OPTIONS]);

  hasComputerCode = signal<boolean>(false);
  isExistingRecord = signal<boolean>(false);
  isEditMode = signal<boolean>(false);
  loadingRecord = signal<boolean>(false);
  saving = signal<boolean>(false);
  loadedApplicant = signal<ApplicantArms | null>(null);
  validationErrors = signal<ArmsValidationErrorItem[]>([]);

  // Quick print box (matching bottom-left print controls in reference screen)
  printCompCode = signal<string>('');
  printYear = signal<string>(new Date().getFullYear().toString());

  armsForm: FormGroup = this.fb.group({
    computerCode: [''],
    year: [new Date().getFullYear().toString(), [Validators.required, Validators.pattern(/^\d{4}$/)]],
    dateOfApplication: [this.todayYmd(), Validators.required],
    filenoNdalalis: [''],
    applicantName: ['', [Validators.required, Validators.minLength(2)]],
    applicantFname: ['', Validators.required],
    applicantAddress: ['', Validators.required],
    sexCode: ['M'],
    weapon: [''],
    tehsilCode: [null],
    villageCode: [null],
    psCd: [null]
  });

  ngOnInit(): void {
    this.loadMasterDropdowns();

    // Support optional route params if navigated with compCode/year
    this.route.queryParamMap.subscribe((params) => {
      const compCode = params.get('compCode');
      const year = params.get('year');
      if (compCode && year) {
        this.armsForm.patchValue({ computerCode: compCode, year }, { emitEvent: false });
        this.hasComputerCode.set(true);
        this.fetchApplicantDetails(compCode, year);
      }
    });

    // Fetch record automatically when Computer Code changes
    this.armsForm.get('computerCode')?.valueChanges.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe((compCode) => {
      const isNotEmpty = compCode !== null && compCode !== '' && Number(compCode) !== 0;
      this.hasComputerCode.set(isNotEmpty);

      if (!isNotEmpty) {
        this.resetFormKeepingYear();
      } else {
        const year = this.armsForm.get('year')?.value || new Date().getFullYear().toString();
        this.printCompCode.set(String(compCode));
        this.printYear.set(String(year));
        this.fetchApplicantDetails(compCode, year);
      }
    });

    this.armsForm.get('year')?.valueChanges.subscribe((year) => {
      const compCode = this.armsForm.get('computerCode')?.value;
      if (year) {
        this.printYear.set(String(year));
      }
      if (compCode && year && /^\d{4}$/.test(String(year))) {
        this.fetchApplicantDetails(compCode, year);
      }
    });

    // Cascade Tehsil -> Villages
    this.armsForm.get('tehsilCode')?.valueChanges.subscribe((tehsilCode) => {
      if (tehsilCode !== null && tehsilCode !== '' && Number(tehsilCode) > 0) {
        this.fetchVillagesByTehsil(Number(tehsilCode));
      } else {
        this.villages.set([]);
        this.armsForm.get('villageCode')?.setValue(null, { emitEvent: false });
      }
    });
  }

  private todayYmd(): string {
    return new Date().toISOString().substring(0, 10);
  }

  private formatDateYmd(value: unknown): string {
    if (!value) return this.todayYmd();
    if (value instanceof Date) {
      const yyyy = value.getFullYear();
      const mm = String(value.getMonth() + 1).padStart(2, '0');
      const dd = String(value.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
    const str = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
      return str.substring(0, 10);
    }
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      const yyyy = parsed.getFullYear();
      const mm = String(parsed.getMonth() + 1).padStart(2, '0');
      const dd = String(parsed.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
    return this.todayYmd();
  }

  loadMasterDropdowns(): void {
    this.tehsilService.getAllTehsils().subscribe({
      next: (res) => this.tehsils.set(res || []),
      error: (err) => console.error('Failed to load tehsils', err)
    });

    this.policeStationService.getAllPoliceStations().subscribe({
      next: (res) => this.policeStations.set(res || []),
      error: (err) => console.error('Failed to load police stations', err)
    });
  }

  fetchVillagesByTehsil(tehsilCode: number, preserveVillageCode?: number | null): void {
    this.villageService.getVillagesByTehsil(tehsilCode).subscribe({
      next: (res) => {
        this.villages.set(res || []);
        if (preserveVillageCode !== undefined) {
          this.armsForm.get('villageCode')?.setValue(preserveVillageCode, { emitEvent: false });
        }
      },
      error: (err) => {
        console.error('Failed to load villages', err);
        this.villages.set([]);
      }
    });
  }

  fetchApplicantDetails(compCode: string | number, year: string): void {
    this.loadingRecord.set(true);
    this.armsService.getApplicant(compCode, year).subscribe({
      next: (app) => {
        this.loadingRecord.set(false);
        if (!app) return;
        this.isExistingRecord.set(true);
        this.isEditMode.set(true);
        this.loadedApplicant.set(app);
        this.validationErrors.set([]);
        this.patchApplicantIntoForm(app);
      },
      error: () => {
        this.loadingRecord.set(false);
        this.isExistingRecord.set(false);
        this.loadedApplicant.set(null);
      }
    });
  }

  private patchApplicantIntoForm(app: ApplicantArms): void {
    if (app.weapon && !this.weaponOptions().includes(app.weapon)) {
      this.weaponOptions.update((list) => [app.weapon!, ...list]);
    }

    const tehsilCd = app.tehsilCode ?? null;
    const villageCd = app.villageCode ?? app.newVillcd ?? null;

    this.armsForm.patchValue({
      computerCode: app.id?.compCode ?? '',
      year: app.id?.dateOfApplication ? app.id.dateOfApplication.substring(0, 4) : this.armsForm.get('year')?.value,
      dateOfApplication: app.id?.dateOfApplication ?? this.todayYmd(),
      filenoNdalalis: app.filenoNdalalis ?? '',
      applicantName: app.applicantName ?? '',
      applicantFname: app.applicantFname ?? '',
      applicantAddress: app.applicantAddress ?? '',
      sexCode: app.sexCode || 'M',
      weapon: app.weapon ?? '',
      tehsilCode: tehsilCd,
      villageCode: villageCd,
      psCd: app.psCd ?? null
    }, { emitEvent: false });

    if (tehsilCd) {
      this.fetchVillagesByTehsil(tehsilCd, villageCd);
    } else {
      this.villages.set([]);
    }

    this.hasComputerCode.set(true);
    this.printCompCode.set(String(app.id?.compCode ?? ''));
    if (app.id?.dateOfApplication) {
      this.printYear.set(app.id.dateOfApplication.substring(0, 4));
    }
  }

  private buildPayload(existing?: ApplicantArms | null): Partial<ApplicantArms> {
    const val = this.armsForm.getRawValue();
    const appDate = this.formatDateYmd(val.dateOfApplication);
    const tehsilCode = val.tehsilCode !== null && val.tehsilCode !== '' ? Number(val.tehsilCode) : null;
    const villageCode = val.villageCode !== null && val.villageCode !== '' ? Number(val.villageCode) : null;
    const psCd = val.psCd !== null && val.psCd !== '' ? Number(val.psCd) : null;

    return {
      ...(existing || {}),
      id: {
        compCode: Number(val.computerCode) || 0,
        dateOfApplication: appDate
      },
      certificateCode: existing?.certificateCode ?? 1,
      applicantName: (val.applicantName || '').trim(),
      applicantFname: (val.applicantFname || '').trim(),
      applicantAddress: (val.applicantAddress || '').trim(),
      sexCode: val.sexCode || 'M',
      filenoNdalalis: (val.filenoNdalalis || '').trim() || null,
      weapon: val.weapon || null,
      tehsilCode,
      villageCode,
      newVillcd: villageCode,
      psCd,
      districtCode: existing?.districtCode ?? 1723
    };
  }

  private collectValidationErrors(): ArmsValidationErrorItem[] {
    const errors: ArmsValidationErrorItem[] = [];
    for (const key of Object.keys(this.armsForm.controls)) {
      const ctrl = this.armsForm.get(key);
      if (ctrl && ctrl.enabled && ctrl.invalid) {
        const meta = ARMS_FIELD_META[key];
        const label = meta?.label || key;
        let reason = 'Invalid value';
        if (ctrl.errors?.['required']) reason = 'Required';
        else if (ctrl.errors?.['minlength']) reason = `At least ${ctrl.errors['minlength'].requiredLength} characters`;
        else if (ctrl.errors?.['pattern']) reason = 'Invalid format';
        errors.push({ controlName: key, label, reason });
      }
    }
    return errors;
  }

  focusField(item: ArmsValidationErrorItem): void {
    const el = document.querySelector(`[formcontrolname="${item.controlName}"]`) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
  }

  onAdd(): void {
    if (this.armsForm.invalid) {
      this.armsForm.markAllAsTouched();
      this.validationErrors.set(this.collectValidationErrors());
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    this.validationErrors.set([]);
    this.saving.set(true);
    const payload = this.buildPayload(null);

    this.armsService.addApplicant(payload).subscribe({
      next: (created) => {
        this.saving.set(false);
        alert(`Arms Licence Application Added! Comp. Code: ${created.id?.compCode}`);
        this.isExistingRecord.set(true);
        this.isEditMode.set(true);
        this.loadedApplicant.set(created);
        this.patchApplicantIntoForm(created);
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Error adding arms applicant:', err);
        alert('Failed to add Arms applicant. Please check console/server logs.');
      }
    });
  }

  onEdit(): void {
    if (!this.hasComputerCode()) {
      alert('Enter a Comp. Code first to edit an existing record.');
      return;
    }
    this.isEditMode.set(true);
    const el = document.querySelector('[formcontrolname="applicantName"]') as HTMLElement | null;
    el?.focus();
  }

  onSave(): void {
    const val = this.armsForm.getRawValue();
    const compCode = val.computerCode;
    const year = val.year || new Date().getFullYear().toString();

    if (!compCode) {
      alert('Please enter a Comp. Code or use ADD for a new application.');
      return;
    }

    if (this.armsForm.invalid) {
      this.armsForm.markAllAsTouched();
      this.validationErrors.set(this.collectValidationErrors());
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    this.validationErrors.set([]);
    this.saving.set(true);
    const payload = this.buildPayload(this.loadedApplicant());

    this.armsService.updateApplicant(compCode, year, payload).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.loadedApplicant.set(updated);
        this.patchApplicantIntoForm(updated);
        alert('Arms Licence Application Updated Successfully!');
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Error updating arms applicant:', err);
        alert('Failed to update Arms applicant.');
      }
    });
  }

  onDelete(): void {
    const val = this.armsForm.getRawValue();
    const compCode = val.computerCode;
    const year = val.year || new Date().getFullYear().toString();

    if (!compCode) {
      alert('Please specify a Comp. Code to delete.');
      return;
    }

    if (window.confirm(`Are you sure you want to delete Arms application with Comp. Code: ${compCode} (${year})?`)) {
      this.armsService.deleteApplicant(compCode, year).subscribe({
        next: () => {
          alert('Arms Licence Application Deleted Successfully!');
          this.onClearForm();
        },
        error: (err) => {
          console.error('Error deleting arms applicant:', err);
          alert('Failed to delete Arms applicant.');
        }
      });
    }
  }

  onClearForm(): void {
    this.armsForm.get('computerCode')?.setValue('', { emitEvent: false });
    this.resetFormKeepingYear();
  }

  private resetFormKeepingYear(): void {
    const currentYear = this.armsForm.get('year')?.value || new Date().getFullYear().toString();
    this.hasComputerCode.set(false);
    this.isExistingRecord.set(false);
    this.isEditMode.set(false);
    this.loadedApplicant.set(null);
    this.validationErrors.set([]);
    this.villages.set([]);
    this.printCompCode.set('');
    this.printYear.set(currentYear);

    this.armsForm.patchValue({
      year: currentYear,
      dateOfApplication: this.todayYmd(),
      filenoNdalalis: '',
      applicantName: '',
      applicantFname: '',
      applicantAddress: '',
      sexCode: 'M',
      weapon: '',
      tehsilCode: null,
      villageCode: null,
      psCd: null
    }, { emitEvent: false });
    this.armsForm.markAsUntouched();
  }

  onPrint(): void {
    const compCode = this.printCompCode() || this.armsForm.get('computerCode')?.value;
    const year = this.printYear() || this.armsForm.get('year')?.value || new Date().getFullYear().toString();

    if (!compCode) {
      window.print();
      return;
    }

    const payload: ReportRequest = {
      reportName: 'Acknowledgement slip application',
      parameters: {
        comp_code: String(compCode),
        year: String(year)
      }
    };

    this.reportService.downloadReport(payload).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Arms-Acknowledgement-${compCode}-${year}.pdf`;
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

  goToStatus(): void {
    const compCode = this.armsForm.get('computerCode')?.value;
    const year = this.armsForm.get('year')?.value;
    if (compCode && year) {
      this.router.navigate(['/arms-status'], { queryParams: { compCode, year } });
    } else {
      this.router.navigate(['/arms-status']);
    }
  }
}
