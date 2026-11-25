import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './authService';
import { backendUrl } from '../config/config';

export interface ReportRequest {
  reportName: string;
  parameters: {
    comp_code: string;
    year: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api`;

  downloadReport(requestPayload: ReportRequest): Observable<Blob> {
    const token = this.authService.token();
    const headers = new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    });

    // responseType: 'blob' is crucial for handling file downloads
    return this.http.post(`${this.baseUrl}/reports/download`, requestPayload, {
      headers,
      responseType: 'blob'
    });
  }
}