import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private baseUrl = 'http://127.0.0.1:8000';

  constructor(private http: HttpClient) {}

  register(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/register/`, data);
  }

  login(data: any): Observable<any> {
    // Utilisez l'endpoint qui fonctionne avec Postman
    return this.http.post(`${this.baseUrl}/api/login/`, data).pipe(
      tap((response: any) => {
        // Sauvegarder les tokens et le username lors de la connexion
        if (response.access) {
          localStorage.setItem('access_token', response.access);
        }
        if (response.refresh) {
          localStorage.setItem('refresh_token', response.refresh);
        }
        if (response.user && response.user.username) {
          localStorage.setItem('username', response.user.username);
        }
        if (response.user && response.user.email) {
          localStorage.setItem('user_email', response.user.email);
        }
        console.log('✅ Login successful, tokens saved');
      })
    );
  }
  logout(): Observable<any> {
    const refresh = localStorage.getItem('refresh_token');
    return this.http.post(`${this.baseUrl}/logout/`, { refresh }).pipe(
      tap(() => {
        // Nettoyer le localStorage lors de la déconnexion
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('username');
        localStorage.removeItem('user_email');
        console.log('✅ Logout successful, tokens cleared');
      })
    );
  }

  // Méthode pour vérifier si l'utilisateur est authentifié
  isAuthenticated(): boolean {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      return !!localStorage.getItem('access_token');
    }
    return false;
  }

  // Méthode pour obtenir le username actuel
  getCurrentUsername(): string | null {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      return localStorage.getItem('username');
    }
    return null;
  }

  // Méthode pour obtenir l'email actuel
  getCurrentUserEmail(): string | null {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      return localStorage.getItem('user_email');
    }
    return null;
  }
}