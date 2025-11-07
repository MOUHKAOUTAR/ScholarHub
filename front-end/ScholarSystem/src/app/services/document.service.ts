import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http'; // ← Ajoutez HttpParams
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DocumentService {
  private baseUrl = 'http://127.0.0.1:8000/documents';

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json'
    });
  }

  getAll(): Observable<any> {
    return this.http.get(`${this.baseUrl}/`, { headers: this.getHeaders() });
  }

  advancedSearch(filters: { q?: string; tag?: string; domain?: string; author?: string; date?: string }): Observable<any> {
  // Si tous les filtres sont vides, retournez directement getAll()
  if (!filters.q && !filters.tag && !filters.domain && !filters.author && !filters.date) {
    console.log('🔍 Aucun filtre - retour de tous les documents');
    return this.getAll();
  }

  let url = `${this.baseUrl}/search/?`;
  const params = [];
  if (filters.q) params.push(`query=${encodeURIComponent(filters.q)}`);
  if (filters.tag) params.push(`tags=${encodeURIComponent(filters.tag)}`);
  if (filters.domain) params.push(`domain=${encodeURIComponent(filters.domain)}`);
  if (filters.author) params.push(`author=${encodeURIComponent(filters.author)}`);
  if (filters.date) params.push(`publication_date=${encodeURIComponent(filters.date)}`);
  url += params.join('&');
  
  console.log('🔍 URL de recherche:', url);
  return this.http.get(url, { headers: this.getHeaders() });
}
}