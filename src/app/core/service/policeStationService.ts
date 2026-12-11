import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './authService';
import { backendUrl } from '../config/config';
import { PoliceStation } from '../../shared/model/master-data';

@Injectable({
  providedIn: 'root'
})
export class PoliceStationService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api/police-stations`;

  private getHeaders(): HttpHeaders {
    const token = this.authService.token();
    return new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    });
  }

  getAllPoliceStations(): Observable<PoliceStation[]> {
    return this.http.get<PoliceStation[]>(this.baseUrl, { headers: this.getHeaders() });
  }

  getPoliceStationById(psCode: number): Observable<PoliceStation> {
    return this.http.get<PoliceStation>(`${this.baseUrl}/${psCode}`, { headers: this.getHeaders() });
  }

  createPoliceStation(payload: Partial<PoliceStation>): Observable<PoliceStation> {
    return this.http.post<PoliceStation>(this.baseUrl, payload, { headers: this.getHeaders() });
  }

  updatePoliceStation(psCode: number, payload: Partial<PoliceStation>): Observable<PoliceStation> {
    return this.http.put<PoliceStation>(`${this.baseUrl}/${psCode}`, payload, { headers: this.getHeaders() });
  }

  deletePoliceStation(psCode: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${psCode}`, { headers: this.getHeaders() });
  }
}
