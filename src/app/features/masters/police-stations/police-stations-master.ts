import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MasterShell } from '../../../shared/components/master-shell/master-shell';
import { PoliceStationService } from '../../../core/service/policeStationService';
import { SubdivisionService } from '../../../core/service/subdivisionService';
import { AuthService } from '../../../core/service/authService';
import { PoliceStation } from '../../../shared/model/master-data';
import { SubDivision } from '../../../shared/model/subdivision';

@Component({
  selector: 'app-police-stations-master',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MasterShell],
  templateUrl: './police-stations-master.html'
})
export class PoliceStationsMaster implements OnInit {
  private fb = inject(FormBuilder);
  private psService = inject(PoliceStationService);
  private subdivisionService = inject(SubdivisionService);
  private authService = inject(AuthService);

  items = signal<PoliceStation[]>([]);
  subdivisions = signal<SubDivision[]>([]);
  loading = signal<boolean>(false);
  saving = signal<boolean>(false);
  searchTerm = signal<string>('');
  pageSize = signal<number>(50);
  currentPage = signal<number>(1);

  modalOpen = signal<boolean>(false);
  isEditMode = signal<boolean>(false);
  editingRecord = signal<PoliceStation | null>(null);

  form: FormGroup = this.fb.group({
    psCode: [null, Validators.required],
    psNa: ['', Validators.required],
    psHindi: [''],
    pscd: [''],
    statecd: ['23'],
    distcd: ['1723'],
    subDivCd: [null],
    sdmDesc: [''],
    oic1: [null],
    oic2: [null],
    oic3: [null],
    fromDate: [''],
    toDate: ['']
  });

  filteredItems = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    if (!q) return this.items();
    return this.items().filter((item) =>
      String(item.psCode).includes(q) ||
      (item.psNa || '').toLowerCase().includes(q) ||
      (item.psHindi || '').toLowerCase().includes(q) ||
      (item.pscd || '').toLowerCase().includes(q) ||
      (item.sdmDesc || '').toLowerCase().includes(q)
    );
  });

  paginatedItems = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredItems().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.loadData();
    this.subdivisionService.getSubdivisions().subscribe({
      next: (res) => this.subdivisions.set(res || []),
      error: (err) => console.error('Failed to load subdivisions:', err)
    });
  }

  loadData(): void {
    this.loading.set(true);
    this.psService.getAllPoliceStations().subscribe({
      next: (res) => {
        this.items.set(res || []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load police stations:', err);
        this.loading.set(false);
      }
    });
  }

  onReset(): void {
    this.searchTerm.set('');
    this.currentPage.set(1);
  }

  private toNumOrNull(v: unknown): number | null {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  private toDateTimeOrNull(v: unknown): string | null {
    if (!v) return null;
    return `${String(v).substring(0, 10)}T00:00:00`;
  }

  openAddModal(): void {
    this.isEditMode.set(false);
    this.editingRecord.set(null);
    this.form.get('psCode')?.enable();
    this.form.reset({
      psCode: null,
      psNa: '',
      psHindi: '',
      pscd: '',
      statecd: '23',
      distcd: '1723',
      subDivCd: null,
      sdmDesc: '',
      oic1: null,
      oic2: null,
      oic3: null,
      fromDate: '',
      toDate: ''
    });
    this.modalOpen.set(true);
  }

  openEditModal(item: PoliceStation): void {
    this.isEditMode.set(true);
    this.editingRecord.set(item);
    this.form.get('psCode')?.disable();
    this.form.patchValue({
      psCode: item.psCode,
      psNa: item.psNa || '',
      psHindi: item.psHindi || '',
      pscd: item.pscd || '',
      statecd: item.statecd || '',
      distcd: item.distcd || '',
      subDivCd: item.subDivCd ?? null,
      sdmDesc: item.sdmDesc || '',
      oic1: item.oic1 ?? null,
      oic2: item.oic2 ?? null,
      oic3: item.oic3 ?? null,
      fromDate: item.fromDate ? String(item.fromDate).substring(0, 10) : '',
      toDate: item.toDate ? String(item.toDate).substring(0, 10) : ''
    });
    this.modalOpen.set(true);
  }

  onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      alert('Please fill in required fields (PS Code and Name).');
      return;
    }

    const raw = this.form.getRawValue();
    const nowIso = new Date().toISOString().substring(0, 19);
    const currentUser = this.authService.currentUser()?.username || 'admin';
    const existing = this.editingRecord();
    const psCode = Number(raw.psCode);

    const payload: Partial<PoliceStation> = {
      ...(existing || {}),
      psCode,
      psNa: (raw.psNa || '').trim(),
      psHindi: (raw.psHindi || '').trim() || null,
      pscd: (raw.pscd || '').trim() || null,
      statecd: (raw.statecd || '').trim() || null,
      distcd: (raw.distcd || '').trim() || null,
      subDivCd: this.toNumOrNull(raw.subDivCd),
      sdmDesc: (raw.sdmDesc || '').trim() || null,
      oic1: this.toNumOrNull(raw.oic1),
      oic2: this.toNumOrNull(raw.oic2),
      oic3: this.toNumOrNull(raw.oic3),
      fromDate: this.toDateTimeOrNull(raw.fromDate),
      toDate: this.toDateTimeOrNull(raw.toDate),
      mdate: nowIso,
      mtime: nowIso,
      muser: currentUser
    };

    this.saving.set(true);
    const request$ = this.isEditMode()
      ? this.psService.updatePoliceStation(psCode, payload)
      : this.psService.createPoliceStation(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.loadData();
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Error saving police station:', err);
        alert('Failed to save police station.');
      }
    });
  }

  onDelete(item: PoliceStation): void {
    if (!window.confirm(`Delete police station "${item.psNa || item.psCode}"?`)) return;
    this.psService.deletePoliceStation(item.psCode).subscribe({
      next: () => this.loadData(),
      error: (err) => {
        console.error('Error deleting police station:', err);
        alert('Failed to delete police station.');
      }
    });
  }
}
