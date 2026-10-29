import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CertificateDetail } from '../../shared/model/certificate';
import { backendUrl } from '../config/config';
import { AuthService } from './authService';

@Injectable({
  providedIn: 'root'
})
export class CertificateService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api/certificates`;

  getCertificateDetails(code: string): Observable<CertificateDetail> {
    // Dynamically retrieve the latest token from AuthService
    const token = this.authService.token(); 

    const headers = new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : ''
    });

    return this.http.get<CertificateDetail>(`${this.baseUrl}/${code}`, { headers });
  }
}