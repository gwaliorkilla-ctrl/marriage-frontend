import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MasterShell } from '../../../shared/components/master-shell/master-shell';
import { DocumentService } from '../../../core/service/documentService';
import { AuthService } from '../../../core/service/authService';
import { DocumentMasterItem } from '../../../shared/model/master-data';

@Component({
  selector: 'app-documents-master',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MasterShell],
  templateUrl: './documents-master.html'
})
export class DocumentsMaster implements OnInit {
  private fb = inject(FormBuilder);
  private documentService = inject(DocumentService);
  private authService = inject(AuthService);

  items = signal<DocumentMasterItem[]>([]);
  loading = signal<boolean>(false);
  saving = signal<boolean>(false);
  searchTerm = signal<string>('');
  pageSize = signal<number>(50);
  currentPage = signal<number>(1);

  modalOpen = signal<boolean>(false);
  isEditMode = signal<boolean>(false);

  form: FormGroup = this.fb.group({
    documentCode: ['', Validators.required],
    documentDesc: ['', Validators.required]
  });

  filteredItems = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    if (!q) return this.items();
    return this.items().filter((item) =>
      (item.documentCode || '').toLowerCase().includes(q) ||
      (item.documentDesc || '').toLowerCase().includes(q) ||
      (item.muser || '').toLowerCase().includes(q)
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
    this.documentService.getAllDocuments().subscribe({
      next: (res) => {
        this.items.set(res || []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load documents:', err);
        this.loading.set(false);
      }
    });
  }

  onReset(): void {
    this.searchTerm.set('');
    this.currentPage.set(1);
  }

  openAddModal(): void {
    this.isEditMode.set(false);
    this.form.get('documentCode')?.enable();
    this.form.reset({
      documentCode: '',
      documentDesc: ''
    });
    this.modalOpen.set(true);
  }

  openEditModal(item: DocumentMasterItem): void {
    this.isEditMode.set(true);
    this.form.get('documentCode')?.disable();
    this.form.patchValue({
      documentCode: item.documentCode,
      documentDesc: item.documentDesc || ''
    });
    this.modalOpen.set(true);
  }

  onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      alert('Please fill in required fields (Document Code and Description).');
      return;
    }

    const raw = this.form.getRawValue();
    const documentCode = String(raw.documentCode).trim();
    const currentUser = this.authService.currentUser()?.username || 'admin';

    const payload: Partial<DocumentMasterItem> = {
      documentCode,
      documentDesc: String(raw.documentDesc).trim(),
      muser: currentUser
    };

    this.saving.set(true);
    const request$ = this.isEditMode()
      ? this.documentService.updateDocument(documentCode, payload)
      : this.documentService.createDocument(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.loadData();
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Error saving document:', err);
        alert('Failed to save document.');
      }
    });
  }

  onDelete(item: DocumentMasterItem): void {
    if (!window.confirm(`Delete document "${item.documentCode}"?`)) return;
    this.documentService.deleteDocument(item.documentCode).subscribe({
      next: () => this.loadData(),
      error: (err) => {
        console.error('Error deleting document:', err);
        alert('Failed to delete document.');
      }
    });
  }
}
