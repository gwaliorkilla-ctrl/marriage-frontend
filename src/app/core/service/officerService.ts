import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DocumentCategory,DocumentResponse } from '../../shared/model/document-category';
import { AuthService } from './authService';
import { Officer } from '../../shared/model/officer';

@Injectable({
  providedIn: 'root'
})
export class OfficerService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = 'http://localhost:8080/api';

  getOfficers(): Observable<Officer[]> {
    const token = this.authService.token();
    const headers = new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : ''
    });

    return this.http.get<Officer[]>(`${this.baseUrl}/officers`, { headers });
  }

}