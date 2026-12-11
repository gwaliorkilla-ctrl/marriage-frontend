import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './authService';
import { backendUrl } from '../config/config';
import { ApplicantArms } from '../../shared/model/arms-applicant';

export interface ArmsFilterQuery {
  compCode?: string | number | null;
  year?: string | number | null;
  applicationDate?: string | null;
  name?: string | null;
  fatherName?: string | null;
  address?: string | null;
  fileNo?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class ArmsApplicantService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api/arms-applicants`;

  private getHeaders(): HttpHeaders {
    const token = this.authService.token();
    return new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    });
  }

  getAllApplicants(): Observable<ApplicantArms[]> {
    return this.http.get<ApplicantArms[]>(this.baseUrl, { headers: this.getHeaders() });
  }

  getApplicant(compCode: string | number, year: string | number): Observable<ApplicantArms> {
    return this.http.get<ApplicantArms>(`${this.baseUrl}/${compCode}?year=${year}`, { headers: this.getHeaders() });
  }

  searchByName(name: string): Observable<ApplicantArms[]> {
    const params = new HttpParams().set('name', name);
    return this.http.get<ApplicantArms[]>(`${this.baseUrl}/search`, {
      headers: this.getHeaders(),
      params
    });
  }

  filterApplicants(query: ArmsFilterQuery): Observable<ApplicantArms[]> {
    let params = new HttpParams();
    if (query.compCode !== null && query.compCode !== undefined && String(query.compCode).trim() !== '') {
      params = params.set('compCode', String(query.compCode).trim());
    }
    if (query.year !== null && query.year !== undefined && String(query.year).trim() !== '') {
      params = params.set('year', String(query.year).trim());
    }
    if (query.applicationDate && query.applicationDate.trim() !== '') {
      params = params.set('applicationDate', query.applicationDate.trim());
    }
    if (query.name && query.name.trim() !== '') {
      params = params.set('name', query.name.trim());
    }
    if (query.fatherName && query.fatherName.trim() !== '') {
      params = params.set('fatherName', query.fatherName.trim());
    }
    if (query.address && query.address.trim() !== '') {
      params = params.set('address', query.address.trim());
    }
    if (query.fileNo && query.fileNo.trim() !== '') {
      params = params.set('fileNo', query.fileNo.trim());
    }

    return this.http.get<ApplicantArms[]>(`${this.baseUrl}/filter`, {
      headers: this.getHeaders(),
      params
    });
  }

  addApplicant(payload: Partial<ApplicantArms>): Observable<ApplicantArms> {
    return this.http.post<ApplicantArms>(this.baseUrl, payload, { headers: this.getHeaders() });
  }

  updateApplicant(compCode: string | number, year: string | number, payload: Partial<ApplicantArms>): Observable<ApplicantArms> {
    return this.http.put<ApplicantArms>(`${this.baseUrl}/${compCode}?year=${year}`, payload, { headers: this.getHeaders() });
  }

  deleteApplicant(compCode: string | number, year: string | number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${compCode}?year=${year}`, { headers: this.getHeaders() });
  }
}
