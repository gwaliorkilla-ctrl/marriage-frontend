import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './authService';
import { SubDivision } from '../../shared/model/subdivision';
import { backendUrl } from '../config/config';

@Injectable({
  providedIn: 'root'
})
export class SubdivisionService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api`;

  getSubdivisions(): Observable<SubDivision[]> {
    const token = this.authService.token();
    const headers = new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : ''
    });

    return this.http.get<SubDivision[]>(`${this.baseUrl}/subdivisions`, { headers });
  }

}