import { Component, computed, input, model, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-master-shell',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './master-shell.html',
  styleUrls: ['./master-shell.css']
})
export class MasterShell {
  title = input.required<string>();
  subtitle = input<string>('');
  addButtonLabel = input<string>('+ Add New');
  loading = input<boolean>(false);
  totalCount = input<number>(0);
  filteredCount = input<number>(0);
  searchPlaceholder = input<string>('Search...');

  searchTerm = model<string>('');
  pageSize = model<number>(50);
  currentPage = model<number>(1);
  modalOpen = model<boolean>(false);
  modalTitle = input<string>('');
  saving = input<boolean>(false);

  addClick = output<void>();
  refreshClick = output<void>();
  resetClick = output<void>();
  modalSave = output<void>();
  modalClose = output<void>();

  totalPages = computed(() => Math.ceil(this.filteredCount() / this.pageSize()) || 1);

  startEntry = computed(() => {
    if (this.filteredCount() === 0) return 0;
    return (this.currentPage() - 1) * this.pageSize() + 1;
  });

  endEntry = computed(() => {
    const end = this.currentPage() * this.pageSize();
    return end < this.filteredCount() ? end : this.filteredCount();
  });

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
  }

  onPageSizeChange(value: number): void {
    this.pageSize.set(Number(value));
    this.currentPage.set(1);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.modalClose.emit();
  }
}
