import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Certficates } from '../../core/config/config';
import { CertificateService } from '../../core/service/certificateService';
import { CertificateDetail } from '../../shared/model/certificate';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css']
})
export class Dashboard implements OnInit {
  private certificateService = inject(CertificateService);
  private router = inject(Router);

  certificateCodes = Certficates;
  certificates = signal<CertificateDetail[]>([]);
  loading = signal<boolean>(true);
  errorMessage = signal<string>('');

  ngOnInit(): void {
    this.loadAllCertificates();
  }

  loadAllCertificates(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    const requests = this.certificateCodes.map(code => 
      this.certificateService.getCertificateDetails(code)
    );

    forkJoin(requests).subscribe({
      next: (results) => {
        this.certificates.set(results);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error fetching certificates:', err);
        this.errorMessage.set('Failed to load certificate services.');
        this.loading.set(false);
      }
    });
  }

  applyForCertificate(code: string): void {
    // Navigates to Marriage Registration with the selected code
    this.router.navigate(['/apply', code]);
  }
}