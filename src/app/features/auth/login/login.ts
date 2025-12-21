import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { finalize } from 'rxjs/operators';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AuthService } from '../../../core/services/auth.service';
import { getRoleDisplayName, getRoleIcon } from '../../../core/models/user.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatSnackBarModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {
  loading = false;
  hidePassword = true;
  form!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {
    // Si ya está logueado, redirigir
    if (this.auth.isLoggedIn()) {
      this.router.navigate([this.auth.getDefaultRoute()]);
    }

    this.form = this.fb.group({
      usuario: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  onSubmit() {
    if (this.form.invalid) {
      this.snackBar.open('Por favor complete todos los campos correctamente', 'Cerrar', { duration: 3000 });
      return;
    }

    this.loading = true;
    const { usuario, password } = this.form.value;

    this.auth.login(usuario!, password!).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (user) => {
        const roleName = getRoleDisplayName(user.primaryRole);
        const icon = getRoleIcon(user.primaryRole);

        this.snackBar.open(`¡Bienvenido, ${user.nombre}! (${roleName})`, 'Cerrar', { duration: 3000 });

        // Redirección inteligente según rol
        const route = this.auth.getDefaultRoute();
        this.router.navigate([route]);
      },
      error: (err) => {
        const mensaje = err?.message || 'Error al iniciar sesión';
        this.snackBar.open(mensaje, 'Cerrar', {
          duration: 4000,
          panelClass: 'error-snackbar'
        });
      }
    });
  }
  quickLogin(email: string, pass: string) {
    this.form.patchValue({
      usuario: email,
      password: pass
    });
    this.onSubmit();
  }
}
