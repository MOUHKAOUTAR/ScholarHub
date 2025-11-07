import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DocumentService } from '../../services/document.service';
import { PublicationCommentsComponent } from '../publication-comments/publication-comments.component';

@Component({
  selector: 'app-explore-documents',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './explore-documents.component.html',
  styleUrls: ['./explore-documents.component.css']
})
export class ExploreDocumentsComponent implements OnInit {
  documents: any[] = [];
  searchTerm: string = '';
  tag: string = '';
  domain: string = '';
  author: string = '';
  date: string = '';
  isLoading: boolean = false;
  hasSearched: boolean = false;
  initialLoad: boolean = true; // ← NOUVEAU : pour suivre le chargement initial

  constructor(private documentService: DocumentService) {}

  ngOnInit() {
    console.log('🔧 Component initialized - Chargement initial');
    this.initialLoad = true;
    this.loadDocuments();
  }

  loadDocuments() {
    this.isLoading = true;
    console.log('📥 Chargement de tous les documents...');
    
    this.documentService.getAll().subscribe({
      next: (data) => {
        console.log('✅ Documents chargés:', data);
        this.documents = data;
        this.isLoading = false;
        this.hasSearched = false;
        this.initialLoad = false; // ← Chargement initial terminé
      },
      error: (error) => {
        console.error('❌ Erreur chargement documents:', error);
        this.isLoading = false;
        this.initialLoad = false;
      }
    });
  }

  onSearch() {
    // 🔥 CORRECTION : Si c'est le chargement initial, on ne fait rien
    if (this.initialLoad) {
      console.log('🚫 Recherche bloquée pendant le chargement initial');
      return;
    }

    // Si tous les filtres sont vides, on recharge tous les documents
    if (!this.searchTerm && !this.tag && !this.domain && !this.author && !this.date) {
      console.log('🔄 Tous les filtres sont vides - rechargement des documents');
      this.loadDocuments();
      return;
    }

    this.isLoading = true;
    this.hasSearched = true;
    
    const filters = {
      q: this.searchTerm,
      tag: this.tag,
      domain: this.domain,
      author: this.author,
      date: this.date
    };

    console.log('🔍 Lancement recherche avec filtres:', filters);

    this.documentService.advancedSearch(filters).subscribe({
      next: (data) => {
        console.log('✅ Résultats recherche:', data);
        this.documents = data;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('❌ Erreur recherche:', error);
        this.isLoading = false;
        // En cas d'erreur, on recharge tous les documents
        this.loadDocuments();
      }
    });
  }

  // Supprimez complètement onFilterChange() ou laissez-la vide
  onFilterChange() {
    // NE RIEN FAIRE - pas de recherche automatique
  }

  resetFilters() {
    this.searchTerm = '';
    this.tag = '';
    this.domain = '';
    this.author = '';
    this.date = '';
    this.hasSearched = false;
    this.loadDocuments();
  }

  // Nouvelle méthode pour forcer une recherche (seulement quand l'utilisateur clique)
  forceSearch() {
    this.initialLoad = false; // ← On indique que ce n'est plus le chargement initial
    this.onSearch();
  }

  onCommentsUpdated(document: any, event: any) {
  // Mettre à jour les commentaires du document
  const updatedDoc = this.documents.find(d => d.id === document.id);
  if (updatedDoc && event.comments) {
    updatedDoc.comments = event.comments;
  }
}
  
}