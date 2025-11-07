import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PublicationService } from '../../services/publication.service';

@Component({
  selector: 'app-publication-comments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './publication-comments.component.html',
  styleUrls: ['./publication-comments.component.css']
})
export class PublicationCommentsComponent {
  @Input() publication: any;
  @Output() commentsUpdated = new EventEmitter<any>();
  
  newComment = '';
  isSubmitting = false;
  currentUser: any = null;

  constructor(private publicationService: PublicationService) {}

  ngOnInit() {
    this.loadCurrentUser();
  }

  loadCurrentUser() {
    try {
      const userData = localStorage.getItem('currentUser');
      if (userData) {
        this.currentUser = JSON.parse(userData);
      } else {
        // Récupérer depuis le token
        const token = localStorage.getItem('access_token');
        if (token) {
          const payload = JSON.parse(atob(token.split('.')[1]));
          this.currentUser = {
            id: payload.user_id,
            username: payload.username
          };
        }
      }
    } catch (e) {
      console.error('Erreur chargement utilisateur:', e);
    }
  }

  addComment() {
    if (!this.newComment.trim()) {
      alert('Veuillez écrire un commentaire');
      return;
    }

    if (!this.currentUser) {
      alert('Vous devez être connecté pour commenter');
      return;
    }

    this.isSubmitting = true;

    this.publicationService.comment(this.publication.id, { 
      content: this.newComment,
      user: this.currentUser.username 
    }).subscribe({
      next: (response) => {
        console.log('✅ Commentaire ajouté:', response);
        this.newComment = '';
        this.isSubmitting = false;
        // Émettre l'événement pour mettre à jour l'affichage
        this.commentsUpdated.emit(response);
      },
      error: (error) => {
        console.error('❌ Erreur ajout commentaire:', error);
        alert('Erreur: ' + (error.error?.error || 'Impossible d\'ajouter le commentaire'));
        this.isSubmitting = false;
      }
    });
  }

  canDeleteComment(comment: any): boolean {
    return this.currentUser && 
           (comment.user_id === this.currentUser.id || 
            comment.user === this.currentUser.username ||
            this.publication.author?.id === this.currentUser.id);
  }

  deleteComment(commentIndex: number) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce commentaire ?')) {
      return;
    }

    this.publicationService.deleteComment(this.publication.id, commentIndex).subscribe({
      next: (response) => {
        console.log('✅ Commentaire supprimé:', response);
        this.commentsUpdated.emit(response);
      },
      error: (error) => {
        console.error('❌ Erreur suppression commentaire:', error);
        alert('Erreur: ' + (error.error?.error || 'Impossible de supprimer le commentaire'));
      }
    });
  }

  getComments(): any[] {
    return this.publication.comments || [];
  }

  // Formater la date du commentaire
  formatCommentDate(dateString: string): string {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return dateString;
    }
  }
}