import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const platformId = inject(PLATFORM_ID);
  const auth = inject(AuthService);
  const router = inject(Router);

  // On server-side, always allow (the route will be client-rendered anyway)
  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  // On client-side, check authentication
  return auth.isLoggedIn() ? true : router.createUrlTree(['/login']);
};
