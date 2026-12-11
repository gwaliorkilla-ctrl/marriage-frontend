import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DocumentCategory, DocumentResponse } from '../../shared/model/document-category';
import { DocumentMasterItem } from '../../shared/model/master-data';
import { AuthService } from './authService';
import { backendUrl } from '../config/config';

@Injectable({
  providedIn: 'root'
})
export class DocumentService {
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

  getDocumentCategories(certificateCode: string): Observable<DocumentCategory[]> {
    return this.http.get<DocumentCategory[]>(`${this.baseUrl}/document-categories/certificate/${certificateCode}`, { headers: this.getHeaders() });
  }

  getDocumentDescription(documentCode: string): Observable<DocumentResponse> {
    return this.http.get<DocumentResponse>(`${this.baseUrl}/documents/${documentCode}`, { headers: this.getHeaders() });
  }

  getAllDocuments(): Observable<DocumentMasterItem[]> {
    return this.http.get<DocumentMasterItem[]>(`${this.baseUrl}/documents`, { headers: this.getHeaders() });
  }

  createDocument(payload: Partial<DocumentMasterItem>): Observable<DocumentMasterItem> {
    return this.http.post<DocumentMasterItem>(`${this.baseUrl}/documents`, payload, { headers: this.getHeaders() });
  }

  updateDocument(documentCode: string, payload: Partial<DocumentMasterItem>): Observable<DocumentMasterItem> {
    return this.http.put<DocumentMasterItem>(`${this.baseUrl}/documents/${encodeURIComponent(documentCode)}`, payload, { headers: this.getHeaders() });
  }

  deleteDocument(documentCode: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/documents/${encodeURIComponent(documentCode)}`, { headers: this.getHeaders() });
  }
}