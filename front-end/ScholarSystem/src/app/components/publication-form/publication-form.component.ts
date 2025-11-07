import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PublicationService } from '../../services/publication.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-publication-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './publication-form.component.html',
  styleUrls: ['./publication-form.component.css']
})
export class PublicationFormComponent {
  title = '';
  content = '';
  domain = '';
  tags = '';
  document: File | null = null;
  cover_image: File | null = null;
  isSubmitting = false;
  termsAccepted = false;

  constructor(
    private publicationService: PublicationService,
    private router: Router
  ) {}

  onFileChange(event: any, type: 'document' | 'cover_image') {
    const file = event.target.files[0];
    if (file) {
      // Validation de la taille des fichiers
      if (type === 'document' && file.size > 20 * 1024 * 1024) {
        alert('Le document ne doit pas dépasser 20MB');
        event.target.value = '';
        return;
      }
      if (type === 'cover_image' && file.size > 5 * 1024 * 1024) {
        alert('L\'image de couverture ne doit pas dépasser 5MB');
        event.target.value = '';
        return;
      }

      if (type === 'document') this.document = file;
      if (type === 'cover_image') this.cover_image = file;
    }
  }

  onSubmit() {
    // Validation
    if (!this.title || !this.content || !this.domain || !this.document) {
      alert('Veuillez remplir tous les champs obligatoires (*)');
      return;
    }

    if (!this.termsAccepted) {
      alert('Veuillez accepter les conditions d\'utilisation');
      return;
    }

    this.isSubmitting = true;

    // Préparer les données comme attendu par le service
    const publicationData = {
      title: this.title,
      abstract: this.content, // Note: le service attend 'abstract' mais le backend attend 'content'?
      domain: this.domain,
      authorName: this.getCurrentUserName(), // Vous devez implémenter cette méthode
      tags: this.tags
    };
    console.log('📤 Données publication:', publicationData);
    console.log('📤 Document:', this.document?.name);
    console.log('📤 Cover image:', this.cover_image?.name);

    // Appeler le service avec les paramètres séparés
    this.publicationService.create(publicationData, this.document || undefined, this.cover_image || undefined).subscribe({
      next: (response) => {
        console.log('Publication créée:', response);
        alert('Publication créée avec succès !');
        this.resetForm();
        this.router.navigate(['/publications']);
      },
      error: (error) => {
        console.error('Erreur publication:', error);
        alert('Erreur lors de la publication: ' + (error.error?.error || 'Erreur serveur'));
        this.isSubmitting = false;
      }
    });
  }

  // Méthode pour obtenir le nom d'utilisateur actuel
  private getCurrentUserName(): string {
    // Implémentation pour récupérer le nom d'utilisateur connecté
    // Par exemple, depuis le localStorage ou un service d'authentification
    try {
      const userData = localStorage.getItem('currentUser');
      if (userData) {
        const user = JSON.parse(userData);
        return user.username || 'Utilisateur';
      }
    } catch (e) {
      console.error('Erreur récupération utilisateur:', e);
    }
    return 'Utilisateur';
  }

  private resetForm() {
    this.title = '';
    this.content = '';
    this.domain = '';
    this.tags = '';
    this.document = null;
    this.cover_image = null;
    this.termsAccepted = false;
    this.isSubmitting = false;
    
    // Réinitialiser les champs fichier dans le DOM
    const fileInputs = document.querySelectorAll('input[type="file"]');
    fileInputs.forEach(input => (input as HTMLInputElement).value = '');
  }
}