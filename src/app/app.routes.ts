import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login';
import { ShellComponent } from './core/shell/shell';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  // Public Routes
  { path: 'login', component: LoginComponent },

  // Authenticated Routes with Shell (Sidebar + Topbar)
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      // Asistencia Routes
      {
        path: 'asistencia',
        loadComponent: () => import('./features/asistencia/asistencia').then(m => m.AsistenciaComponent)
      },

      // Gestión por tipo de personal - Asistencia filtrada por tipo
      {
        path: 'gestion',
        children: [
          { path: 'medicos', loadComponent: () => import('./features/asistencia/asistencia').then(m => m.AsistenciaComponent) },
          { path: 'enfermeros', loadComponent: () => import('./features/asistencia/asistencia').then(m => m.AsistenciaComponent) },
          { path: 'imagenes', loadComponent: () => import('./features/asistencia/asistencia').then(m => m.AsistenciaComponent) },
          { path: 'laboratorio', loadComponent: () => import('./features/asistencia/asistencia').then(m => m.AsistenciaComponent) },
          { path: 'nutricion', loadComponent: () => import('./features/asistencia/asistencia').then(m => m.AsistenciaComponent) },
          { path: 'terapia', loadComponent: () => import('./features/asistencia/asistencia').then(m => m.AsistenciaComponent) },
          { path: '', redirectTo: 'medicos', pathMatch: 'full' }
        ]
      },

      // Admin Dashboard & Users
      {
        path: 'admin',
        children: [
          { path: 'dashboard', loadComponent: () => import('./features/asistencia/asistencia').then(m => m.AsistenciaComponent) },
          { path: 'users', loadComponent: () => import('./features/admin/users/users').then(m => m.UsersComponent) },
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
      },

      // Default route inside shell
      { path: '', redirectTo: 'gestion', pathMatch: 'full' }
    ]
  },

  // Fallback
  { path: '**', redirectTo: 'login' }
];
