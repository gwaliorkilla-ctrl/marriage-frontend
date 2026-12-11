import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './authService';
import { backendUrl } from '../config/config';
import { AppUser } from '../../shared/model/master-data';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${backendUrl}/api/auth/users`;

  private getHeaders(): HttpHeaders {
    const token = this.authService.token();
    return new HttpHeaders({
      'accept': '*/*',
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    });
  }

  getAllUsers(): Observable<AppUser[]> {
    return this.http.get<AppUser[]>(this.baseUrl, { headers: this.getHeaders() });
  }

  getUserByUsername(username: string): Observable<AppUser> {
    return this.http.get<AppUser>(`${this.baseUrl}/${encodeURIComponent(username)}`, { headers: this.getHeaders() });
  }

  createUser(payload: Partial<AppUser>): Observable<AppUser> {
    return this.http.post<AppUser>(this.baseUrl, payload, { headers: this.getHeaders() });
  }

  updateUser(username: string, payload: Partial<AppUser>): Observable<AppUser> {
    return this.http.put<AppUser>(`${this.baseUrl}/${encodeURIComponent(username)}`, payload, { headers: this.getHeaders() });
  }

  resetLoginCount(username: string): Observable<AppUser> {
    return this.http.patch<AppUser>(`${this.baseUrl}/${encodeURIComponent(username)}/reset-login-count`, {}, { headers: this.getHeaders() });
  }

  deleteUser(username: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${encodeURIComponent(username)}`, { headers: this.getHeaders() });
  }
}
