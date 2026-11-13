// certificateService.ts
import { inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap, of, forkJoin } from 'rxjs';
import { CertificateDetail } from '../../shared/model/certificate';
import { backendUrl, Certficates } from '../config/config';
import { AuthService } from './authService';

@Injectable({
  providedIn: 'root'
})
export class CertificateService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api/certificates`;

  certificatesCache = signal<CertificateDetail[]>([]);

  getCertificateDetails(code: string): Observable<CertificateDetail> {
    const token = this.authService.token(); 
    const headers = new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : ''
    });

    return this.http.get<CertificateDetail>(`${this.baseUrl}/${code}`, { headers }).pipe(
      tap((certificate) => {
        this.certificatesCache.update(currentList => {
          const index = currentList.findIndex(c => c.certificateCode === certificate.certificateCode);
          if (index !== -1) {
            const updated = [...currentList];
            updated[index] = certificate;
            return updated;
          } else {
            return [...currentList, certificate];
          }
        });
      })
    );
  }

  getCertificateByCode(code: string): CertificateDetail | undefined {
    return this.certificatesCache().find(c => c.certificateCode === code);
  }

  setCertificates(certificates: CertificateDetail[]): void {
    this.certificatesCache.set(certificates);
  }

  /**
   * Centralized loader: Fetches all certificates via forkJoin only if cache is empty.
   * This eliminates duplicate code across dashboard and child components.
   */
  loadAllCertificates(): Observable<CertificateDetail[]> {
    // If cache already has data, return it immediately as an observable stream
    if (this.certificatesCache().length > 0) {
      return of(this.certificatesCache());
    }

    // Otherwise, perform the forkJoin automatically using config codes
    const requests = Certficates.map(code => this.getCertificateDetails(code));
    return forkJoin(requests).pipe(
      tap(results => this.setCertificates(results))
    );
  }
}