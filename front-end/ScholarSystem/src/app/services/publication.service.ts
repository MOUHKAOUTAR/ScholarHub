import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ 
  providedIn: 'root' 
})
export class PublicationService {
  private baseUrl = 'http://127.0.0.1:8000/publications';
  private isBrowser: boolean;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) platformId: any
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  private getHeaders(): HttpHeaders {
    let token: string | null = null;
    
    if (this.isBrowser) {
      token = localStorage.getItem('access_token');
    }

    return new HttpHeaders({
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    });
  }

  getAll(): Observable<any> {
    return this.http.get(`${this.baseUrl}/`, { headers: this.getHeaders() });
  }

  search(q: string, tag: string = ''): Observable<any> {
    let url = `${this.baseUrl}/search/?q=${q}`;
    if (tag) url += `&tag=${tag}`;
    return this.http.get(url, { headers: this.getHeaders() });
  }
create(publicationData: any, file?: File, coverImage?: File): Observable<any> {
  const formData = new FormData();
  
  console.log('🛠️ SERVICE - Création publication:', {
    title: publicationData.title,
    abstract: publicationData.abstract,
    domain: publicationData.domain,
    authorName: publicationData.authorName,
    tags: publicationData.tags,
    file: file?.name,
    coverImage: coverImage?.name
  });
  
  // Ajouter les champs textuels
  formData.append('title', publicationData.title);
  formData.append('content', publicationData.abstract); // Backend attend 'content'
  formData.append('domain', publicationData.domain);
  formData.append('author_name', publicationData.authorName);
  
  // Traiter les tags
  let tags = [];
  if (publicationData.tags && publicationData.tags.trim()) {
    tags = publicationData.tags.split(',').map((tag: string) => tag.trim()).filter((tag: string) => tag.length > 0);
  }
  
  console.log('🛠️ SERVICE - Tags:', tags);
  formData.append('tags', JSON.stringify(tags));
  
  // Ajouter les fichiers
  if (file) {
    console.log('🛠️ SERVICE - Document:', file.name, file.size, file.type);
    formData.append('document', file, file.name);
  }
  
  if (coverImage) {
    console.log('🛠️ SERVICE - Cover image:', coverImage.name, coverImage.size, coverImage.type);
    formData.append('cover_image', coverImage, coverImage.name);
  }

  // Headers - important: ne pas mettre Content-Type pour FormData
  const token = localStorage.getItem('access_token');
  const headers = new HttpHeaders({
    'Authorization': token ? `Bearer ${token}` : ''
  });

  console.log('🛠️ SERVICE - Envoi vers:', `${this.baseUrl}/`);
  
  return this.http.post(`${this.baseUrl}/`, formData, { headers });
}

  like(publicationId: number): Observable<any> {
    return this.http.post(`${this.baseUrl}/${publicationId}/like/`, {}, {
      headers: this.getHeaders()
    });
  }

  dislike(publicationId: number): Observable<any> {
    return this.http.post(`${this.baseUrl}/${publicationId}/dislike/`, {}, {
      headers: this.getHeaders()
    });
  }

  comment(publicationId: number, commentData: { content: string; user: string }): Observable<any> {
        const headers = this.getHeadersWithCSRF();
        return this.http.post(`${this.baseUrl}/${publicationId}/comment/`, commentData, { 
          headers,
          withCredentials: true // Important pour les sessions Django
        });
      }

      // Nouvelle méthode pour inclure le token CSRF
      private getHeadersWithCSRF(): HttpHeaders {
        const csrfToken = this.getCSRFToken();
        
        let headers = new HttpHeaders({
          'Content-Type': 'application/json'
        });

        if (csrfToken) {
          headers = headers.set('X-CSRFToken', csrfToken);
        }

        return headers;
      }

      // Méthode pour récupérer le token CSRF depuis les cookies
      private getCSRFToken(): string {
        const name = 'csrftoken';
        let cookieValue = '';
        if (document.cookie && document.cookie !== '') {
          const cookies = document.cookie.split(';');
          for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
              cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
              break;
            }
          }
        }
        return cookieValue;
      }

  deleteComment(publicationId: number, commentIndex: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/${publicationId}/comment/${commentIndex}/`, { 
      headers: this.getHeaders() 
    });
  }

  cleanComments(publicationId: number): Observable<any> {
    return this.http.post(`${this.baseUrl}/${publicationId}/clean-comments/`, {}, { 
      headers: this.getHeaders() 
    });
  }

  cleanAllComments(): Observable<any> {
    return this.http.post(`${this.baseUrl}/clean-all-comments/`, {}, { 
      headers: this.getHeaders() 
    });
  }

  download(publicationId: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${publicationId}/download/`, {
      headers: this.getHeaders(),
      responseType: 'blob'
    });
  }

  delete(publicationId: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/${publicationId}/`, {
      headers: this.getHeaders()
    });
  }

  // 🔥 CORRECTION : Ajout de la propriété 'sort'
  advancedSearch(filters: { 
    q?: string; 
    tag?: string; 
    domain?: string; 
    author?: string; 
    date?: string;
    sort?: string; // ← PROPRIÉTÉ AJOUTÉE
  }): Observable<any> {
    let url = `${this.baseUrl}/search/?`;
    const params = [];
    if (filters.q) params.push(`q=${encodeURIComponent(filters.q)}`);
    if (filters.tag) params.push(`tag=${encodeURIComponent(filters.tag)}`);
    if (filters.domain) params.push(`domain=${encodeURIComponent(filters.domain)}`);
    if (filters.author) params.push(`author=${encodeURIComponent(filters.author)}`);
    if (filters.date) params.push(`date=${encodeURIComponent(filters.date)}`);
    if (filters.sort) params.push(`sort=${encodeURIComponent(filters.sort)}`); // ← UTILISATION AJOUTÉE
    url += params.join('&');
    
    console.log('🔍 Publication Search URL:', url);
    
    return this.http.get(url, { headers: this.getHeaders() });
  }

    deletePublication(id: number): Observable<any> {
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      });
      return this.http.delete(`${this.baseUrl}/${id}/`, { headers });
    }



  
}