import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DocumentCategory,DocumentResponse } from '../../shared/model/document-category';
import { AuthService } from './authService';
import { backendUrl } from '../config/config';

@Injectable({
  providedIn: 'root'
})
export class DocumentService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api`;

  getDocumentCategories(certificateCode: string): Observable<DocumentCategory[]> {
    const token = this.authService.token();
    const headers = new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : ''
    });

    return this.http.get<DocumentCategory[]>(`${this.baseUrl}/document-categories/certificate/${certificateCode}`, { headers });
  }

  // New API call for document description
  getDocumentDescription(documentCode: string): Observable<DocumentResponse> {
    const token = this.authService.token();
    const headers = new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : ''
    });

    return this.http.get<DocumentResponse>(`${this.baseUrl}/documents/${documentCode}`, { headers });
  }
}