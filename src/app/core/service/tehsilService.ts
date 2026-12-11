import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './authService';
import { backendUrl } from '../config/config';
import { Tehsil } from '../../shared/model/master-data';

@Injectable({
  providedIn: 'root'
})
export class TehsilService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api/tehsils`;

  private getHeaders(): HttpHeaders {
    const token = this.authService.token();
    return new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    });
  }

  getAllTehsils(): Observable<Tehsil[]> {
    return this.http.get<Tehsil[]>(this.baseUrl, { headers: this.getHeaders() });
  }

  getTehsilById(tehsilCode: number): Observable<Tehsil> {
    return this.http.get<Tehsil>(`${this.baseUrl}/${tehsilCode}`, { headers: this.getHeaders() });
  }

  getTehsilsByDistrict(districtCode: number): Observable<Tehsil[]> {
    return this.http.get<Tehsil[]>(`${this.baseUrl}/district/${districtCode}`, { headers: this.getHeaders() });
  }

  createTehsil(payload: Partial<Tehsil>): Observable<Tehsil> {
    return this.http.post<Tehsil>(this.baseUrl, payload, { headers: this.getHeaders() });
  }

  updateTehsil(tehsilCode: number, payload: Partial<Tehsil>): Observable<Tehsil> {
    return this.http.put<Tehsil>(`${this.baseUrl}/${tehsilCode}`, payload, { headers: this.getHeaders() });
  }

  deleteTehsil(tehsilCode: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${tehsilCode}`, { headers: this.getHeaders() });
  }
}
