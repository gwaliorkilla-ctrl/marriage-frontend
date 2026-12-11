import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MasterShell } from '../../../shared/components/master-shell/master-shell';
import { OfficerService } from '../../../core/service/officerService';
import { AuthService } from '../../../core/service/authService';
import { Officer } from '../../../shared/model/officer';

@Component({
  selector: 'app-officers-master',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MasterShell],
  templateUrl: './officers-master.html'
})
export class OfficersMaster implements OnInit {
  private fb = inject(FormBuilder);
  private officerService = inject(OfficerService);
  private authService = inject(AuthService);

  items = signal<Officer[]>([]);
  loading = signal<boolean>(false);
  saving = signal<boolean>(false);
  searchTerm = signal<string>('');
  statusFilter = signal<string>('ALL');
  pageSize = signal<number>(50);
  currentPage = signal<number>(1);

  modalOpen = signal<boolean>(false);
  isEditMode = signal<boolean>(false);
  editingRecord = signal<Officer | null>(null);

  form: FormGroup = this.fb.group({
    officerCode: ['', Validators.required],
    officerName: ['', Validators.required],
    desigCode: [''],
    department: [''],
    currentYn: ['Y', Validators.required],
    samCentreCd: [''],
    priority: [null],
    fromDate: [''],
    toDate: ['']
  });

  filteredItems = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    const activeFilter = this.statusFilter();
    return this.items().filter((item) => {
      if (activeFilter !== 'ALL' && (item.currentYn || '').toUpperCase() !== activeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (item.officerCode || '').toLowerCase().includes(q) ||
        (item.officerName || '').toLowerCase().includes(q) ||
        (item.desigCode || '').toLowerCase().includes(q) ||
        (item.department || '').toLowerCase().includes(q)
      );
    });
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
    this.officerService.getOfficers().subscribe({
      next: (res) => {
        this.items.set(res || []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load officers:', err);
        this.loading.set(false);
      }
    });
  }

  onReset(): void {
    this.searchTerm.set('');
    this.statusFilter.set('ALL');
    this.currentPage.set(1);
  }

  openAddModal(): void {
    this.isEditMode.set(false);
    this.editingRecord.set(null);
    this.form.get('officerCode')?.enable();
    this.form.reset({
      officerCode: '',
      officerName: '',
      desigCode: '',
      department: '',
      currentYn: 'Y',
      samCentreCd: '',
      priority: null,
      fromDate: '',
      toDate: ''
    });
    this.modalOpen.set(true);
  }

  openEditModal(item: Officer): void {
    this.isEditMode.set(true);
    this.editingRecord.set(item);
    this.form.get('officerCode')?.disable();
    this.form.patchValue({
      officerCode: item.officerCode,
      officerName: item.officerName || '',
      desigCode: item.desigCode || '',
      department: item.department || '',
      currentYn: item.currentYn || 'Y',
      samCentreCd: item.samCentreCd || '',
      priority: item.priority ?? null,
      fromDate: item.fromDate ? String(item.fromDate).substring(0, 10) : '',
      toDate: item.toDate ? String(item.toDate).substring(0, 10) : ''
    });
    this.modalOpen.set(true);
  }

  onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      alert('Please fill in required fields.');
      return;
    }

    const raw = this.form.getRawValue();
    const now = new Date();
    const currentDate = now.toISOString().substring(0, 10);
    const currentTime = now.toTimeString().substring(0, 8);
    const currentUser = this.authService.currentUser()?.username || 'admin';
    const existing = this.editingRecord();

    const payload: Partial<Officer> = {
      ...(existing || {}),
      officerCode: String(raw.officerCode).trim(),
      officerName: String(raw.officerName).trim(),
      desigCode: (raw.desigCode || '').trim() || undefined,
      department: (raw.department || '').trim() || undefined,
      currentYn: raw.currentYn || 'Y',
      samCentreCd: (raw.samCentreCd || '').trim() || undefined,
      priority: raw.priority !== null && raw.priority !== '' ? Number(raw.priority) : null,
      fromDate: raw.fromDate || null,
      toDate: raw.toDate || null,
      mdate: currentDate,
      mtime: currentTime,
      muser: currentUser
    };

    this.saving.set(true);
    const request$ = this.isEditMode()
      ? this.officerService.updateOfficer(payload.officerCode!, payload)
      : this.officerService.createOfficer(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.loadData();
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Error saving officer:', err);
        alert('Failed to save officer.');
      }
    });
  }

  onDelete(item: Officer): void {
    if (!window.confirm(`Delete officer "${item.officerCode}"?`)) return;
    this.officerService.deleteOfficer(item.officerCode).subscribe({
      next: () => this.loadData(),
      error: (err) => {
        console.error('Error deleting officer:', err);
        alert('Failed to delete officer.');
      }
    });
  }
}
