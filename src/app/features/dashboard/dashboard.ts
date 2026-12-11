import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CertificateService } from '../../core/service/certificateService';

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

  certificates = this.certificateService.certificatesCache; // Read directly from service signal
  loading = signal<boolean>(true);
  errorMessage = signal<string>('');

  ngOnInit(): void {
    this.loading.set(true);
    this.certificateService.loadAllCertificates().subscribe({
      next: () => {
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
    this.router.navigate(['/apply', code]);
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
  }
}