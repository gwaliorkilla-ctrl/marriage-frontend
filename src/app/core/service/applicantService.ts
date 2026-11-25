import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './authService';
import { backendUrl } from '../config/config';
@Injectable({
  providedIn: 'root'
})
export class ApplicantService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api`;

  private getHeaders(): HttpHeaders {
    const token = this.authService.token();
    return new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    });
  }

  getApplicant(compCode: string, year: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/marriage-applicants/${compCode}?year=${year}`, { headers: this.getHeaders() });
  }

  addApplicant(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/marriage-applicants`, payload, { headers: this.getHeaders() });
  }

  updateApplicant(compCode: string, year: string, payload: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/marriage-applicants/${compCode}?year=${year}`, payload, { headers: this.getHeaders() });
  }

  deleteApplicant(compCode: string, year: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/marriage-applicants/${compCode}?year=${year}`, { headers: this.getHeaders() });
  }

  searchApplicant(name: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/marriage-applicants/search?name=${name}`, { headers: this.getHeaders() });
  }
}