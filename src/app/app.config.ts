import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
import { jwtInterceptor } from './core/interceptors/jwt-interceptor';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { SpanishPaginatorIntl } from './core/i18n/spanish-paginator-intl';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Zoneless mode - components must use signals or ChangeDetectorRef
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideClientHydration(withEventReplay()),

    provideAnimations(),
    provideHttpClient(
      withFetch(),
      withInterceptors([
        jwtInterceptor
      ])
    ),

    // Spanish localization for Material Paginator
    { provide: MatPaginatorIntl, useClass: SpanishPaginatorIntl }
  ]
};
