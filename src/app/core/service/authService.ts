import { HttpClient,HttpHeaders } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { AuthResponse,TokenPayload } from '../../shared/model/auth';
import { backendUrl } from '../config/config';
import { jwtDecode } from 'jwt-decode';

@Service()
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  currentUser = signal<AuthResponse | null>(this.getValidSession());

  isLoggedIn = computed(() => this.currentUser() !== null);

  token = computed(() => this.currentUser()?.token ?? null);
  
  handleLogin(username: string, password: string) {

    return this.http.post<AuthResponse>(
      `${backendUrl}/api/auth/login`,
      {
        username,
        password,
      }
    ).pipe(
      tap((auth) => {
        const token = auth.token;
        const decoded = jwtDecode<TokenPayload>(token);
        const expirationDate = new Date(decoded.exp * 1000);

        localStorage.setItem('auth_user', JSON.stringify(auth));
        localStorage.setItem('auth_user_expiry', expirationDate.getTime().toString());

        this.currentUser.set(auth);
      })
    );
  }
  logout() {
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_user_expiry');
    this.currentUser.set(null);
    this.router.navigate(['/']);
  }

  private getValidSession(): AuthResponse | null {
    const userStr = localStorage.getItem('auth_user');
    const expiryStr = localStorage.getItem('auth_user_expiry');

    if (!userStr || !expiryStr) {
      return null;
    }

    const expiryTime = Number(expiryStr);
    const now = Date.now();

    if (now > expiryTime) {
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_user_expiry');
      return null;
    }

    return JSON.parse(userStr);
  }
}