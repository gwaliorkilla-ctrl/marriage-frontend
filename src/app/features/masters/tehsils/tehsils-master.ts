import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MasterShell } from '../../../shared/components/master-shell/master-shell';
import { TehsilService } from '../../../core/service/tehsilService';
import { Tehsil } from '../../../shared/model/master-data';

@Component({
  selector: 'app-tehsils-master',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MasterShell],
  templateUrl: './tehsils-master.html'
})
export class TehsilsMaster implements OnInit {
  private fb = inject(FormBuilder);
  private tehsilService = inject(TehsilService);

  items = signal<Tehsil[]>([]);
  loading = signal<boolean>(false);
  saving = signal<boolean>(false);
  searchTerm = signal<string>('');
  pageSize = signal<number>(50);
  currentPage = signal<number>(1);

  modalOpen = signal<boolean>(false);
  isEditMode = signal<boolean>(false);

  form: FormGroup = this.fb.group({
    tehsilCode: [null, Validators.required],
    tehsilName: ['', Validators.required],
    tehsilHqName: [''],
    districtCode: [1723, Validators.required],
    stateCode: [23],
    noofvillages: [null],
    noofpanchayats: [null]
  });

  filteredItems = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    if (!q) return this.items();
    return this.items().filter((item) =>
      String(item.tehsilCode).includes(q) ||
      (item.tehsilName || '').toLowerCase().includes(q) ||
      (item.tehsilHqName || '').toLowerCase().includes(q) ||
      String(item.districtCode ?? '').includes(q)
    );
  });

  paginatedItems = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredItems().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.tehsilService.getAllTehsils().subscribe({
      next: (res) => {
        this.items.set(res || []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load tehsils:', err);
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

  openAddModal(): void {
    this.isEditMode.set(false);
    this.form.get('tehsilCode')?.enable();
    this.form.reset({
      tehsilCode: null,
      tehsilName: '',
      tehsilHqName: '',
      districtCode: 1723,
      stateCode: 23,
      noofvillages: null,
      noofpanchayats: null
    });
    this.modalOpen.set(true);
  }

  openEditModal(item: Tehsil): void {
    this.isEditMode.set(true);
    this.form.get('tehsilCode')?.disable();
    this.form.patchValue({
      tehsilCode: item.tehsilCode,
      tehsilName: item.tehsilName || '',
      tehsilHqName: item.tehsilHqName || '',
      districtCode: item.districtCode,
      stateCode: item.stateCode ?? null,
      noofvillages: item.noofvillages ?? null,
      noofpanchayats: item.noofpanchayats ?? null
    });
    this.modalOpen.set(true);
  }

  onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      alert('Please fill in required fields (Tehsil Code, Name, District Code).');
      return;
    }

    const raw = this.form.getRawValue();
    const tehsilCode = Number(raw.tehsilCode);

    const payload: Partial<Tehsil> = {
      tehsilCode,
      tehsilName: (raw.tehsilName || '').trim(),
      tehsilHqName: (raw.tehsilHqName || '').trim() || null,
      districtCode: Number(raw.districtCode),
      stateCode: this.toNumOrNull(raw.stateCode),
      noofvillages: this.toNumOrNull(raw.noofvillages),
      noofpanchayats: this.toNumOrNull(raw.noofpanchayats)
    };

    this.saving.set(true);
    const request$ = this.isEditMode()
      ? this.tehsilService.updateTehsil(tehsilCode, payload)
      : this.tehsilService.createTehsil(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.loadData();
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Error saving tehsil:', err);
        alert('Failed to save tehsil.');
      }
    });
  }

  onDelete(item: Tehsil): void {
    if (!window.confirm(`Delete tehsil "${item.tehsilName || item.tehsilCode}"?`)) return;
    this.tehsilService.deleteTehsil(item.tehsilCode).subscribe({
      next: () => this.loadData(),
      error: (err) => {
        console.error('Error deleting tehsil:', err);
        alert('Failed to delete tehsil.');
      }
    });
  }
}
