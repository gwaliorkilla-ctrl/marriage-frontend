import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './authService';
import { backendUrl } from '../config/config';
import { Village } from '../../shared/model/master-data';

@Injectable({
  providedIn: 'root'
})
export class VillageService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api/villages`;

  private getHeaders(): HttpHeaders {
    const token = this.authService.token();
    return new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    });
  }

  getAllVillages(): Observable<Village[]> {
    return this.http.get<Village[]>(this.baseUrl, { headers: this.getHeaders() });
  }

  getVillageById(villageCode: number): Observable<Village> {
    return this.http.get<Village>(`${this.baseUrl}/${villageCode}`, { headers: this.getHeaders() });
  }

  getVillagesByTehsil(tehsilCode: number): Observable<Village[]> {
    return this.http.get<Village[]>(`${this.baseUrl}/tehsil/${tehsilCode}`, { headers: this.getHeaders() });
  }

  createVillage(payload: Partial<Village>): Observable<Village> {
    return this.http.post<Village>(this.baseUrl, payload, { headers: this.getHeaders() });
  }

  updateVillage(villageCode: number, payload: Partial<Village>): Observable<Village> {
    return this.http.put<Village>(`${this.baseUrl}/${villageCode}`, payload, { headers: this.getHeaders() });
  }

  deleteVillage(villageCode: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${villageCode}`, { headers: this.getHeaders() });
  }
}
