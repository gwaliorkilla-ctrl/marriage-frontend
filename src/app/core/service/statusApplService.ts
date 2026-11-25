import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './authService';
import { backendUrl } from '../config/config';

export interface StatusAppl {
  statusCode: number;
  statusDescription: string;
  mydesc: string;
}

@Injectable({
  providedIn: 'root'
})
export class StatusApplService {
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

  getAllStatuses(): Observable<StatusAppl[]> {
    return this.http.get<StatusAppl[]>(`${this.baseUrl}/status-appl`, { headers: this.getHeaders() });
  }

  getStatusById(id: number): Observable<StatusAppl> {
    return this.http.get<StatusAppl>(`${this.baseUrl}/status-appl/${id}`, { headers: this.getHeaders() });
  }

  addStatus(payload: StatusAppl): Observable<StatusAppl> {
    return this.http.post<StatusAppl>(`${this.baseUrl}/status-appl`, payload, { headers: this.getHeaders() });
  }

  updateStatus(id: number, payload: StatusAppl): Observable<StatusAppl> {
    return this.http.put<StatusAppl>(`${this.baseUrl}/status-appl/${id}`, payload, { headers: this.getHeaders() });
  }

  deleteStatus(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/status-appl/${id}`, { headers: this.getHeaders() });
  }
}