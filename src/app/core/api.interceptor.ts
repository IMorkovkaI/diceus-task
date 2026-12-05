import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { NotificationsService } from './notifications.service';
import { SessionService } from './session.service';

export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);
  const session = inject(SessionService);
  const notices = inject(NotificationsService);
  return session.ready().pipe(
    switchMap(() => next(request.clone({ setHeaders: { Authorization: 'Bearer ' + session.role() } }))),
    catchError((error: unknown) => {
      const status = error instanceof HttpErrorResponse ? error.status : 0;
      const messages: Record<number, string> = {
        0: 'The workspace could not reach the API. Check the connection and try again.',
        403: 'This action requires the underwriter role.',
        404: 'This record could not be found.',
        409: 'The record changed or already exists. Review the latest values and try again.',
      };
      notices.show(messages[status] ?? 'The request could not be completed. Please try again.');
      return throwError(() => error);
    }),
  );
};
