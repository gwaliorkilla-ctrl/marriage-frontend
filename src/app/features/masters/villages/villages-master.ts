import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MasterShell } from '../../../shared/components/master-shell/master-shell';
import { VillageService } from '../../../core/service/villageService';
import { TehsilService } from '../../../core/service/tehsilService';
import { Tehsil, Village } from '../../../shared/model/master-data';

@Component({
  selector: 'app-villages-master',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MasterShell],
  templateUrl: './villages-master.html'
})
export class VillagesMaster implements OnInit {
  private fb = inject(FormBuilder);
  private villageService = inject(VillageService);
  private tehsilService = inject(TehsilService);

  items = signal<Village[]>([]);
  tehsils = signal<Tehsil[]>([]);
  loading = signal<boolean>(false);
  saving = signal<boolean>(false);
  searchTerm = signal<string>('');
  tehsilFilter = signal<string>('ALL');
  pageSize = signal<number>(50);
  currentPage = signal<number>(1);

  modalOpen = signal<boolean>(false);
  isEditMode = signal<boolean>(false);

  form: FormGroup = this.fb.group({
    villageCode: [null, Validators.required],
    villageName: ['', Validators.required],
    tehsilCode: [null, Validators.required],
    districtCode: [1723],
    stateCode: [23]
  });

  tehsilNameMap = computed(() => {
    const map = new Map<number, string>();
    for (const t of this.tehsils()) {
      map.set(t.tehsilCode, t.tehsilName || `Tehsil #${t.tehsilCode}`);
    }
    return map;
  });

  filteredItems = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    const tf = this.tehsilFilter();
    return this.items().filter((item) => {
      if (tf !== 'ALL' && String(item.tehsilCode ?? '') !== tf) {
        return false;
      }
      if (!q) return true;
      const tName = (item.tehsilCode ? this.tehsilNameMap().get(item.tehsilCode) || '' : '').toLowerCase();
      return (
        String(item.villageCode).includes(q) ||
        (item.villageName || '').toLowerCase().includes(q) ||
        tName.includes(q)
      );
    });
  });

  paginatedItems = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredItems().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.tehsilService.getAllTehsils().subscribe({
      next: (res) => this.tehsils.set(res || []),
      error: (err) => console.error('Failed to load tehsils:', err)
    });
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.villageService.getAllVillages().subscribe({
      next: (res) => {
        this.items.set(res || []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load villages:', err);
        this.loading.set(false);
      }
    });
  }

  onReset(): void {
    this.searchTerm.set('');
    this.tehsilFilter.set('ALL');
    this.currentPage.set(1);
  }

  getTehsilLabel(code: number | null): string {
    if (code === null || code === undefined) return '-';
    return this.tehsilNameMap().get(code) || String(code);
  }

  private toNumOrNull(v: unknown): number | null {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  openAddModal(): void {
    this.isEditMode.set(false);
    this.form.get('villageCode')?.enable();
    this.form.reset({
      villageCode: null,
      villageName: '',
      tehsilCode: null,
      districtCode: 1723,
      stateCode: 23
    });
    this.modalOpen.set(true);
  }

  openEditModal(item: Village): void {
    this.isEditMode.set(true);
    this.form.get('villageCode')?.disable();
    this.form.patchValue({
      villageCode: item.villageCode,
      villageName: item.villageName || '',
      tehsilCode: item.tehsilCode ?? null,
      districtCode: item.districtCode ?? null,
      stateCode: item.stateCode ?? null
    });
    this.modalOpen.set(true);
  }

  onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      alert('Please fill in required fields (Village Code, Name, Tehsil).');
      return;
    }

    const raw = this.form.getRawValue();
    const villageCode = Number(raw.villageCode);

    const payload: Partial<Village> = {
      villageCode,
      villageName: (raw.villageName || '').trim(),
      tehsilCode: this.toNumOrNull(raw.tehsilCode),
      districtCode: this.toNumOrNull(raw.districtCode),
      stateCode: this.toNumOrNull(raw.stateCode)
    };

    this.saving.set(true);
    const request$ = this.isEditMode()
      ? this.villageService.updateVillage(villageCode, payload)
      : this.villageService.createVillage(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.loadData();
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Error saving village:', err);
        alert('Failed to save village.');
      }
    });
  }

  onDelete(item: Village): void {
    if (!window.confirm(`Delete village "${item.villageName || item.villageCode}"?`)) return;
    this.villageService.deleteVillage(item.villageCode).subscribe({
      next: () => this.loadData(),
      error: (err) => {
        console.error('Error deleting village:', err);
        alert('Failed to delete village.');
      }
    });
  }
}
