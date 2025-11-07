import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private apiUrl = 'http://127.0.0.1:8000/api/gemini/';

  constructor(private http: HttpClient) {}

  // Guide l'utilisateur vers les publications de son thème
  guideToPublications(prompt: string, publications: any[] = []): Observable<any> {
    // Construire un prompt contextuel avec les publications disponibles
    const contextPrompt = this.buildGuidancePrompt(prompt, publications);
    
    const token = localStorage.getItem('access_token');
    const headers = token ? new HttpHeaders({ 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }) : new HttpHeaders({ 'Content-Type': 'application/json' });

    return this.http.post<any>(this.apiUrl, { 
      prompt: contextPrompt 
    }, { headers });
  }

  // Envoie un message simple (gardé pour compatibilité)
  sendMessage(prompt: string): Observable<any> {
    const token = localStorage.getItem('access_token');
    const headers = token ? new HttpHeaders({ 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }) : new HttpHeaders({ 'Content-Type': 'application/json' });

    return this.http.post<any>(this.apiUrl, { 
      prompt: prompt 
    }, { headers });
  }

  getHistory(): Observable<any> {
    const token = localStorage.getItem('access_token');
    const headers = token ? new HttpHeaders({ 'Authorization': `Bearer ${token}` }) : undefined;
    return this.http.get<any>(`${this.apiUrl}history/`, { headers });
  }

  // Construit un prompt intelligent pour guider vers les publications
  private buildGuidancePrompt(userPrompt: string, publications: any[]): string {
    if (publications.length === 0) {
      return `L'utilisateur cherche: "${userPrompt}". 
      Guide-le pour trouver des publications académiques. 
      Suggère-lui des domaines de recherche ou conseille-lui d'utiliser les filtres par domaine. 
      Sois utile et encourageant.`;
    }

    // Analyser les publications disponibles pour des suggestions pertinentes
    const domains = [...new Set(publications.map(p => p.domain))];
    const tags = [...new Set(publications.flatMap(p => p.tags || []))];
    
    return `L'utilisateur cherche: "${userPrompt}".

CONTEXTE DES PUBLICATIONS DISPONIBLES:
- Domaines disponibles: ${domains.join(', ')}
- Tags populaires: ${tags.slice(0, 10).join(', ')}

TON RÔLE: Guide l'utilisateur vers les publications pertinentes.
- Suggère des domaines spécifiques basés sur sa recherche
- Mentionne des tags qui pourraient l'intéresser
- Propose d'utiliser les filtres par domaine
- Sois concis et utile (max 3-4 phrases)

Réponse en français:`;
  }
}