import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';
import { User, UserRole, LoginResponse, TokenPayload, getPrimaryRole } from '../models/user.model';
import { environment } from '../../../environments/environment';

const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'current_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly _user$ = new BehaviorSubject<User | null>(this.loadStoredUser());

  readonly user$ = this._user$.asObservable();

  get currentUser(): User | null { return this._user$.value; }

  get token(): string | null {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  }

  private loadStoredUser(): User | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const stored = localStorage.getItem(USER_KEY);

      if (!token || !stored) {
        this.clearStoredData();
        return null;
      }

      if (this.isTokenExpired(token)) {
        this.clearStoredData();
        return null;
      }

      return JSON.parse(stored) as User;
    } catch {
      this.clearStoredData();
      return null;
    }
  }

  private clearStoredData(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = token.split('.')[1];
      const decoded = JSON.parse(atob(payload));
      if (!decoded.exp) return false;
      const expirationDate = decoded.exp * 1000;
      return Date.now() >= expirationDate;
    } catch {
      return true;
    }
  }

  private decodeToken(token: string): TokenPayload | null {
    try {
      const payload = token.split('.')[1];
      const decoded = atob(payload);
      return JSON.parse(decoded) as TokenPayload;
    } catch {
      return null;
    }
  }

  login(email: string, password: string): Observable<User> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
      email,
      password
    }).pipe(
      map(response => {
        // Store token
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(TOKEN_KEY, response.token);
        }

        // Decode token to get user info
        const payload = this.decodeToken(response.token);
        const roles = response.roles || [];

        // Determine primary role using helper
        const primaryRole = getPrimaryRole(roles);

        const user: User = {
          id: payload?.nameid || '',
          email: payload?.email || email,
          nombre: response.userName,
          primaryRole: primaryRole,
          roles: roles,
          personaId: payload?.PersonaId ? parseInt(payload.PersonaId, 10) : undefined
        };

        // Store user
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(USER_KEY, JSON.stringify(user));
        }

        this._user$.next(user);
        return user;
      }),
      catchError(error => {
        let message = 'Error al iniciar sesión';

        if (error.status === 401) {
          message = 'Usuario o contraseña incorrectos';
        } else if (error.status === 403) {
          message = 'No tienes permisos para acceder';
        } else if (error.status === 0 || error.status === 504) {
          message = 'No se puede conectar al servidor';
        } else if (error.error?.message) {
          message = error.error.message;
        } else if (error.error?.detail) {
          message = error.error.detail;
        }

        return throwError(() => new Error(message));
      })
    );
  }

  logout(): Promise<void> {
    return new Promise((resolve) => {
      this.http.post(`${environment.apiUrl}/auth/logout`, {}).pipe(
        catchError(() => of(null))
      ).subscribe(() => {
        this.clearSession();
        resolve();
      });
    });
  }

  private clearSession(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
    this._user$.next(null);
  }

  isLoggedIn(): boolean {
    return !!this._user$.value && !!this.token;
  }

  hasRole(role: string): boolean {
    const user = this._user$.value;
    if (!user) return false;
    return user.roles.map(r => r.toLowerCase()).includes(role.toLowerCase());
  }

  isAdmin(): boolean {
    const user = this._user$.value;
    if (!user) return false;
    return user.primaryRole === 'Admin' || this.hasRole('admin') || this.hasRole('administrador');
  }

  // Helper para obtener la ruta inicial según el rol
  getDefaultRoute(): string {
    const user = this._user$.value;
    if (!user) return '/login';

    switch (user.primaryRole) {
      case 'Admin':
        return '/admin/dashboard';
      case 'User-Medicos':
        return '/gestion/medicos';
      case 'User-Enfermeros':
        return '/gestion/enfermeros';
      case 'User-Imagenes':
        return '/gestion/imagenes';
      case 'User-Laboratorio':
        return '/gestion/laboratorio';
      case 'User-Nutricion':
        return '/gestion/nutricion';
      case 'User-Terapia':
        return '/gestion/terapia';
      default:
        return '/gestion/medicos';
    }
  }
}
