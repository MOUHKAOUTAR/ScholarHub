import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { HttpHeaders } from '@angular/common/http';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,        // Pour *ngIf et autres directives
    ReactiveFormsModule, // Pour formGroup, formControlName
    RouterModule         // Pour routerLink
  ],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent implements OnInit {
  registerForm: FormGroup;
  errorMessage: string = '';
  successMessage: string = '';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient
  ) {
    this.registerForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      password2: ['', [Validators.required]]
    }, { validator: this.passwordMatchValidator });
  }

  ngOnInit(): void {}

  passwordMatchValidator(control: AbstractControl) {
    const password = control.get('password');
    const password2 = control.get('password2'); // Correction: enlevé l'espace
    
    if (password && password2 && password.value !== password2.value) {
      return { passwordsMismatch: true };
    }
    return null;
  }

  getPasswordStrength(): number {
    const password = this.registerForm.get('password')?.value || '';
    let strength = 0;
    
    if (password.length >= 6) strength++;
    if (password.length >= 10) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z\d]/.test(password)) strength++;

    return strength;
  }

  getPasswordStrengthClass(): string {
    const strength = this.getPasswordStrength();
    if (strength <= 2) return 'strength-fill strength-weak';
    if (strength <= 4) return 'strength-fill strength-medium';
    return 'strength-fill strength-strong';
  }

  getPasswordStrengthWidth(): string {
    const strength = this.getPasswordStrength();
    if (strength <= 2) return '33%';
    if (strength <= 4) return '66%';
    return '100%';
  }

  getPasswordStrengthText(): string {
    const strength = this.getPasswordStrength();
    if (this.registerForm.get('password')?.value.length === 0) return '';
    if (strength <= 2) return 'Weak password';
    if (strength <= 4) return 'Medium password';
    return 'Strong password';
  }

  getPasswordStrengthColor(): string {
    const strength = this.getPasswordStrength();
    if (strength <= 2) return '#ef4444';
    if (strength <= 4) return '#f59e0b';
    return '#10b981';
  }

  onSubmit(): void {
    if (this.registerForm.valid) {
      const userData = {
        username: this.registerForm.value.username,
        email: this.registerForm.value.email,
        password: this.registerForm.value.password,
        password2: this.registerForm.value.password2 // Correction: utilisation de password2
      };

      // 🔥 AJOUTER L'APPEL HTTP
      this.http.post('http://localhost:8000/api/register/', userData)
        .subscribe({
          next: (response) => {
            console.log('Success:', response);
            this.successMessage = 'Account created successfully!';
            this.errorMessage = '';
            
            setTimeout(() => {
              this.router.navigate(['/login']);
            }, 1500);
          },
          error: (error) => {
            console.error('Error:', error);
            this.errorMessage = error.error?.message || 'Registration failed';
            this.successMessage = '';
          }
        });
    } else {
      this.errorMessage = 'Please fix the errors in the form';
      this.markFormGroupTouched();
    }
  }

  private markFormGroupTouched() {
    Object.keys(this.registerForm.controls).forEach(key => {
      const control = this.registerForm.get(key);
      control?.markAsTouched();
    });
  }

  // Méthodes pratiques pour accéder aux contrôles du formulaire
  get username() { return this.registerForm.get('username'); }
  get email() { return this.registerForm.get('email'); }
  get password() { return this.registerForm.get('password'); }
  get password2() { return this.registerForm.get('password2'); } // Correction: remplacé confirmPassword par password2
}