import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './authService';

@Injectable({
  providedIn: 'root'
})
export class ApplicantService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = 'http://localhost:8080/api';

  private getHeaders(): HttpHeaders {
    const token = this.authService.token();
    return new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    });
  }

  // Fetch applicant by compCode and year (Matching your GET curl)
  getApplicant(compCode: string, year: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/marriage-applicants/${compCode}?year=${year}`, { 
      headers: this.getHeaders() 
    });
  }

  // Save / Submit applicant (Matching your POST curl)
  saveApplicant(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/marriage-applicants`, payload, { 
      headers: this.getHeaders() 
    });
  }
}