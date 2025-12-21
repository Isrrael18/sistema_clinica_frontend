import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'current_user';

/**
 * Checks if a JWT token is expired
 */
function isTokenExpired(token: string): boolean {
  try {
    const payload = token.split('.')[1];
    const decoded = JSON.parse(atob(payload));
    if (!decoded.exp) return false;

    // exp is in seconds, Date.now() is in milliseconds
    const expirationDate = decoded.exp * 1000;
    return Date.now() >= expirationDate;
  } catch {
    return true; // If we can't decode it, consider it expired
  }
}

/**
 * Clears all auth data from localStorage
 */
function clearAuthData(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);

  // Only add token for API requests
  if (req.url.startsWith(environment.apiUrl)) {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;

    if (token) {
      // Check if token is expired before using it
      if (isTokenExpired(token)) {
        clearAuthData();
        router.navigate(['/login'], { replaceUrl: true });
        return throwError(() => new Error('Token expirado'));
      }

      req = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        // Clear all auth data and redirect to login
        clearAuthData();
        router.navigate(['/login'], { replaceUrl: true });
      }
      return throwError(() => error);
    })
  );
};
