import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  form = { username: '', password: '' };
  errorMessage = '';
  isLoading = false;

  constructor(private authService: AuthService, private router: Router) {}

  goToRegister() {
    this.router.navigate(['/register']);
  }

  onSubmit() {
    this.errorMessage = '';
    
    if (!this.form.username || !this.form.password) {
      this.errorMessage = 'Tous les champs sont obligatoires.';
      return;
    }

    this.isLoading = true;

    this.authService.login(this.form).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        
        // Stockage des tokens
        localStorage.setItem('access_token', res.access);
        localStorage.setItem('refresh_token', res.refresh);
        
        // Décodage du payload JWT
        const payload = JSON.parse(atob(res.access.split('.')[1]));
        
        // Stockage des informations utilisateur
        this.storeUserInfo(res, payload);
        
        // Redirection
        this.router.navigate(['/']);
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = 'Identifiants invalides. Vérifiez votre email/nom d\'utilisateur et votre mot de passe.';
        console.error('Login error:', error);
      }
    });
  }

  private storeUserInfo(res: any, payload: any) {
    // Stocke le username depuis la réponse backend si présent
    if (res.username) {
      localStorage.setItem('username', res.username);
    } else if (payload.username) {
      localStorage.setItem('username', payload.username);
    } else {
      localStorage.removeItem('username');
    }
    
    localStorage.setItem('role', payload.role);
    
    if (res.email) {
      localStorage.setItem('email', res.email);
    }
    
    if (res.date_joined) {
      localStorage.setItem('date_joined', res.date_joined);
    }
  }
}