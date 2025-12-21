import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatSidenavModule, MatSidenav } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, distinctUntilChanged } from 'rxjs/operators';

import { AuthService } from '../services/auth.service';
import { User, getRoleDisplayName, getRoleIcon } from '../models/user.model';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    CommonModule, RouterModule,
    MatSidenavModule, MatListModule, MatToolbarModule, MatIconModule,
    MatButtonModule, MatDividerModule, MatMenuModule, MatTooltipModule
  ],
  templateUrl: './shell.html',
  styleUrls: ['./shell.css']
})
export class ShellComponent {
  private readonly auth = inject(AuthService);
  private readonly bp = inject(BreakpointObserver);
  private readonly router = inject(Router);

  user = toSignal<User | null>(this.auth.user$, { initialValue: null });

  // Computed properties based on new role structure
  role = computed(() => this.user()?.primaryRole ?? 'User-Medicos');
  roleDisplay = computed(() => getRoleDisplayName(this.role()));
  roleIcon = computed(() => getRoleIcon(this.role()));

  isAdmin = computed(() => {
    const user = this.user();
    if (!user) return false;
    return user.primaryRole === 'Admin';
  });

  isMobile = toSignal(
    this.bp.observe([Breakpoints.Handset, Breakpoints.Tablet]).pipe(
      map(res => res.matches),
      distinctUntilChanged()
    ),
    { initialValue: this.bp.isMatched([Breakpoints.Handset, Breakpoints.Tablet]) }
  );

  // Dynamic menu based on role
  menu = computed(() => {
    const role = this.role();

    // Admin has access to all
    if (role === 'Admin') {
      return [
        { label: 'Dashboard', icon: 'dashboard', path: '/admin/dashboard' },
        { label: 'Gestión Usuarios', icon: 'people', path: '/admin/users' },
        { label: 'Horarios', icon: 'event_available', path: '/asistencia' },
        { label: 'Médicos', icon: 'medical_services', path: '/gestion/medicos' },
        { label: 'Enfermeros', icon: 'vaccines', path: '/gestion/enfermeros' },
        { label: 'Imágenes', icon: 'radiology', path: '/gestion/imagenes' },
        { label: 'Laboratorio', icon: 'science', path: '/gestion/laboratorio' },
        { label: 'Nutrición', icon: 'restaurant', path: '/gestion/nutricion' },
        { label: 'Terapia', icon: 'self_improvement', path: '/gestion/terapia' },
      ];
    }

    // User types only see their section
    const pathMap: Record<string, string> = {
      'User-Medicos': '/gestion/medicos',
      'User-Enfermeros': '/gestion/enfermeros',
      'User-Imagenes': '/gestion/imagenes',
      'User-Laboratorio': '/gestion/laboratorio',
      'User-Nutricion': '/gestion/nutricion',
      'User-Terapia': '/gestion/terapia'
    };

    const labelMap: Record<string, string> = {
      'User-Medicos': 'Mis Médicos',
      'User-Enfermeros': 'Mis Enfermeros',
      'User-Imagenes': 'Mis Imágenes',
      'User-Laboratorio': 'Mi Laboratorio',
      'User-Nutricion': 'Mi Nutrición',
      'User-Terapia': 'Mi Terapia'
    };

    return [
      { label: labelMap[role] || 'Mis Profesionales', icon: getRoleIcon(role), path: pathMap[role] || '/gestion/medicos' },
    ];
  });

  onNavClick(snav: MatSidenav) {
    if (this.isMobile()) snav.close();
  }

  async logout(snav?: MatSidenav) {
    try {
      if (snav && this.isMobile()) await snav.close();
      await this.auth.logout();
      await this.router.navigate(['/login'], { replaceUrl: true });
    } catch (e) {
      console.error('Error al cerrar sesión:', e);
    }
  }
}
