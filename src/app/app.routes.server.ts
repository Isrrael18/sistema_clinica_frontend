import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Login page can be prerendered (it's public)
  {
    path: 'login',
    renderMode: RenderMode.Prerender
  },
  // Default: client-side for any other routes (protected routes need localStorage)
  {
    path: '**',
    renderMode: RenderMode.Client
  }
];
