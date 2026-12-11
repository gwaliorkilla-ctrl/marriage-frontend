import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MasterShell } from '../../../shared/components/master-shell/master-shell';
import { UserService } from '../../../core/service/userService';
import { AuthService } from '../../../core/service/authService';
import { AppUser } from '../../../shared/model/master-data';

@Component({
  selector: 'app-users-master',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MasterShell],
  templateUrl: './users-master.html'
})
export class UsersMaster implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private authService = inject(AuthService);

  items = signal<AppUser[]>([]);
  loading = signal<boolean>(false);
  saving = signal<boolean>(false);
  searchTerm = signal<string>('');
  pageSize = signal<number>(50);
  currentPage = signal<number>(1);

  modalOpen = signal<boolean>(false);
  isEditMode = signal<boolean>(false);

  form: FormGroup = this.fb.group({
    username: ['', Validators.required],
    pass: [''],
    mwindow: [''],
    noLogged: [0]
  });

  filteredItems = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    if (!q) return this.items();
    return this.items().filter((item) =>
      (item.username || '').toLowerCase().includes(q) ||
      (item.mwindow || '').toLowerCase().includes(q) ||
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
    this.userService.getAllUsers().subscribe({
      next: (res) => {
        this.items.set(res || []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load users:', err);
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
    this.form.get('username')?.enable();
    this.form.get('pass')?.setValidators([Validators.required, Validators.minLength(4)]);
    this.form.get('pass')?.updateValueAndValidity();
    this.form.reset({
      username: '',
      pass: '',
      mwindow: '',
      noLogged: 0
    });
    this.modalOpen.set(true);
  }

  openEditModal(item: AppUser): void {
    this.isEditMode.set(true);
    this.form.get('username')?.disable();
    this.form.get('pass')?.clearValidators();
    this.form.get('pass')?.updateValueAndValidity();
    this.form.patchValue({
      username: item.username,
      pass: '',
      mwindow: item.mwindow || '',
      noLogged: item.noLogged ?? 0
    });
    this.modalOpen.set(true);
  }

  onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      alert('Please fill in required fields (Password must be at least 4 characters on creation).');
      return;
    }

    const raw = this.form.getRawValue();
    const username = String(raw.username).trim();
    const currentUser = this.authService.currentUser()?.username || 'admin';

    const payload: Partial<AppUser> = {
      username,
      mwindow: (raw.mwindow || '').trim() || null,
      noLogged: raw.noLogged !== null && raw.noLogged !== '' ? Number(raw.noLogged) : 0,
      muser: currentUser
    };

    if (raw.pass && String(raw.pass).trim() !== '') {
      payload.pass = String(raw.pass);
    }

    this.saving.set(true);
    const request$ = this.isEditMode()
      ? this.userService.updateUser(username, payload)
      : this.userService.createUser(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.loadData();
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Error saving user:', err);
        alert(err?.error || 'Failed to save user.');
      }
    });
  }

  onResetLoginCount(item: AppUser): void {
    if (!window.confirm(`Reset login count for "${item.username}"?`)) return;
    this.userService.resetLoginCount(item.username).subscribe({
      next: () => this.loadData(),
      error: (err) => {
        console.error('Error resetting login count:', err);
        alert('Failed to reset login count.');
      }
    });
  }

  onDelete(item: AppUser): void {
    if (!window.confirm(`Delete user "${item.username}"?`)) return;
    this.userService.deleteUser(item.username).subscribe({
      next: () => this.loadData(),
      error: (err) => {
        console.error('Error deleting user:', err);
        alert('Failed to delete user.');
      }
    });
  }
}
