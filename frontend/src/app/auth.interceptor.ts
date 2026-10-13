import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './services/auth.service';
import { API_BASE_URL } from './api.config';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const ownApi = req.url.startsWith(API_BASE_URL + '/');
  const login = req.url === API_BASE_URL + '/auth/login';
  const token = auth.obtenerToken();
  const request = ownApi && !login && token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(request).pipe(catchError(error => {
    if (ownApi && !login && error.status === 401) {
      auth.cerrarSesion();
      router.navigate(['/login']);
    }
    return throwError(() => error);
  }));
};
