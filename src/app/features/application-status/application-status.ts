import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { ApplicantService } from '../../core/service/applicantService';
import { CertificateService } from '../../core/service/certificateService';
import { CertificateDetail } from '../../shared/model/certificate';
import { debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-application-status',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './application-status.html',
  styleUrls: ['./application-status.css']
})
export class ApplicationStatus implements OnInit {
  private fb = inject(FormBuilder);
  private applicantService = inject(ApplicantService);
  private router = inject(Router);
  private certificateService = inject(CertificateService);

  certificates = signal<CertificateDetail[]>([]);
  allApplicants = signal<any[]>([]);
  loading = signal<boolean>(false);
  selectedApplicant = signal<any | null>(null);

  currentPage = signal<number>(1);
  pageSize = signal<number>(100);

  // Main search form
  filterForm: FormGroup = this.fb.group({
    filterByDate: [false],
    applicationDate: [new Date().toISOString().substring(0, 10)],
    compCode: [''],
    year: [new Date().getFullYear().toString()],
    certificateCode: [''],
    applicantName: [''],
    address: ['']
  });

  // Real-time table inline filter signals for separate addresses
  tableCompCodeFilter = signal<string>('');
  tableGroomFilter = signal<string>('');
  tableBrideFilter = signal<string>('');
  tableGroomAddrFilter = signal<string>('');
  tableBrideAddrFilter = signal<string>('');

  ngOnInit(): void {
    this.certificateService.loadAllCertificates().subscribe({
      next: () => {
        this.certificates.set(this.certificateService.certificatesCache());
      },
      error: (err) => console.error('Failed to load certificates', err)
    });

    this.filterForm.get('applicantName')?.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(() => {
      this.currentPage.set(1);
    });
  }

  filteredApplicants = computed(() => {
    let list = this.allApplicants();
    const val = this.filterForm.value;

    const tComp = this.tableCompCodeFilter().toLowerCase().trim();
    const tGroom = this.tableGroomFilter().toLowerCase().trim();
    const tBride = this.tableBrideFilter().toLowerCase().trim();
    const tGroomAddr = this.tableGroomAddrFilter().toLowerCase().trim();
    const tBrideAddr = this.tableBrideAddrFilter().toLowerCase().trim();

    // Main Form Filters
    if (val.filterByDate && val.applicationDate) {
      list = list.filter(item => {
        const app = item.applicant || item;
        return app.id?.dateOfApplication === val.applicationDate;
      });
    }

    if (val.compCode && val.compCode.trim() !== '') {
      list = list.filter(item => {
        const app = item.applicant || item;
        return String(app.id?.compCode).includes(val.compCode.trim());
      });
    }

    if (val.year && val.year.trim() !== '') {
      list = list.filter(item => {
        const app = item.applicant || item;
        const dateStr = app.id?.dateOfApplication || '';
        return dateStr.startsWith(val.year.trim());
      });
    }

    if (val.certificateCode && val.certificateCode.trim() !== '') {
      list = list.filter(item => {
        const app = item.applicant || item;
        return String(app.certificateCode) === val.certificateCode.trim();
      });
    }

    if (val.applicantName && val.applicantName.trim() !== '') {
      const q = val.applicantName.toLowerCase().trim();
      list = list.filter(item => {
        const app = item.applicant || item;
        const groomName = (app.groom?.name || '').toLowerCase();
        const brideName = (app.bride?.name || '').toLowerCase();
        return groomName.includes(q) || brideName.includes(q);
      });
    }

    if (val.address && val.address.trim() !== '') {
      const addrQ = val.address.toLowerCase().trim();
      list = list.filter(item => {
        const app = item.applicant || item;
        const groomAddr = (app.groom?.presAddr || app.groom?.prmtAddr || '').toLowerCase();
        const brideAddr = (app.bride?.presAddr || app.bride?.prmtAddr || '').toLowerCase();
        return groomAddr.includes(addrQ) || brideAddr.includes(addrQ);
      });
    }

    // Real-time Table Inline Search Filters
    if (tComp !== '') {
      list = list.filter(item => {
        const app = item.applicant || item;
        return String(app.id?.compCode).toLowerCase().includes(tComp);
      });
    }

    if (tGroom !== '') {
      list = list.filter(item => {
        const app = item.applicant || item;
        const groomName = (app.groom?.name || '').toLowerCase();
        return groomName.includes(tGroom);
      });
    }

    if (tBride !== '') {
      list = list.filter(item => {
        const app = item.applicant || item;
        const brideName = (app.bride?.name || '').toLowerCase();
        return brideName.includes(tBride);
      });
    }

    if (tGroomAddr !== '') {
      list = list.filter(item => {
        const app = item.applicant || item;
        const groomAddr = (app.groom?.presAddr || app.groom?.prmtAddr || '').toLowerCase();
        return groomAddr.includes(tGroomAddr);
      });
    }

    if (tBrideAddr !== '') {
      list = list.filter(item => {
        const app = item.applicant || item;
        const brideAddr = (app.bride?.presAddr || app.bride?.prmtAddr || '').toLowerCase();
        return brideAddr.includes(tBrideAddr);
      });
    }

    // Sort by Date of Application in descending order (Most recently added first)
    return [...list].sort((a, b) => {
      const dateA = (a.applicant || a).id?.dateOfApplication || '';
      const dateB = (b.applicant || b).id?.dateOfApplication || '';
      return dateB.localeCompare(dateA);
    });
  });

  paginatedApplicants = computed(() => {
    const filtered = this.filteredApplicants();
    const startIndex = (this.currentPage() - 1) * this.pageSize();
    return filtered.slice(startIndex, startIndex + this.pageSize());
  });

  totalPages = computed(() => {
    return Math.ceil(this.filteredApplicants().length / this.pageSize()) || 1;
  });

  fetchApplicants(): void {
    const val = this.filterForm.value;
    this.loading.set(true);

    if (val.compCode && val.year) {
      this.applicantService.getApplicant(val.compCode, val.year).subscribe({
        next: (res) => {
          this.loading.set(false);
          if (res) {
            const dataArray = Array.isArray(res) ? res : [res];
            this.allApplicants.set(dataArray);
          } else {
            this.allApplicants.set([]);
          }
        },
        error: (err) => {
          console.error('Error fetching applicant:', err);
          this.loading.set(false);
          this.allApplicants.set([]);
        }
      });
    } else if (val.applicantName) {
      this.applicantService.searchApplicant(val.applicantName).subscribe({
        next: (res) => {
          this.loading.set(false);
          const dataArray = Array.isArray(res) ? res : (res ? [res] : []);
          this.allApplicants.set(dataArray);
        },
        error: (err) => {
          console.error('Error searching applicant:', err);
          this.loading.set(false);
          this.allApplicants.set([]);
        }
      });
    } else {
      this.loading.set(false);
      this.allApplicants.set([]);
    }
  }

  onSearch(): void {
    this.currentPage.set(1);
    this.fetchApplicants();
  }

  selectApplicant(item: any): void {
    this.selectedApplicant.set(item);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  onAdd(): void {
    this.router.navigate(['/marriage-registration']);
  }
  onCancel(): void {
    this.filterForm.reset({
      filterByDate: false,
      applicationDate: new Date().toISOString().substring(0, 10),
      compCode: '',
      year: new Date().getFullYear().toString(),
      certificateCode: '',
      applicantName: '',
      address: ''
    });
    this.tableCompCodeFilter.set('');
    this.tableGroomFilter.set('');
    this.tableBrideFilter.set('');
    this.tableGroomAddrFilter.set('');
    this.tableBrideAddrFilter.set('');
    this.selectedApplicant.set(null);
    this.allApplicants.set([]);
  }

  onPrint(): void {
    window.print();
  }

  onExit(): void {
    this.router.navigate(['/dashboard']);
  }
  onEdit(): void {
    const sel = this.selectedApplicant();
    const app = sel?.applicant || sel;
    if (app && app.id?.compCode) {
      // Navigate to the new detail component passing compCode and year
      this.router.navigate(['/detail', app.id.compCode, app.id.dateOfApplication.substring(0, 4)]);
    } else {
      alert('Please select an applicant from the list.');
    }
  }
}