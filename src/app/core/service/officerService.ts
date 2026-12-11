import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './authService';
import { Officer } from '../../shared/model/officer';
import { backendUrl } from '../config/config';

@Injectable({
  providedIn: 'root'
})
export class OfficerService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api/officers`;

  private getHeaders(): HttpHeaders {
    const token = this.authService.token();
    return new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    });
  }

  getOfficers(): Observable<Officer[]> {
    return this.http.get<Officer[]>(this.baseUrl, { headers: this.getHeaders() });
  }

  getOfficerById(officerCode: string): Observable<Officer> {
    return this.http.get<Officer>(`${this.baseUrl}/${encodeURIComponent(officerCode)}`, { headers: this.getHeaders() });
  }

  createOfficer(payload: Partial<Officer>): Observable<Officer> {
    return this.http.post<Officer>(this.baseUrl, payload, { headers: this.getHeaders() });
  }

  updateOfficer(officerCode: string, payload: Partial<Officer>): Observable<Officer> {
    return this.http.put<Officer>(`${this.baseUrl}/${encodeURIComponent(officerCode)}`, payload, { headers: this.getHeaders() });
  }

  deleteOfficer(officerCode: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${encodeURIComponent(officerCode)}`, { headers: this.getHeaders() });
  }
}