import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiInterceptor } from './api.interceptor';
import { NotificationsService } from './notifications.service';
import { SessionService } from './session.service';

describe('Mock API session', () => {
  beforeEach(() => {
    localStorage.removeItem('diceus-role');
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([apiInterceptor])), provideHttpClientTesting()] });
  });

  it('shares the cookie handshake across requests and sends the selected role', () => {
    const http = TestBed.inject(HttpClient);
    const backend = TestBed.inject(HttpTestingController);
    TestBed.inject(SessionService).setRole('viewer');
    http.get('/api/dashboard').subscribe();
    http.get('/api/accounts').subscribe();
    backend.expectNone('/api/dashboard');
    backend.expectOne('/api/session').flush({ ready: true, openTasks: 12 });
    for (const request of backend.match(() => true)) {
      expect(request.request.headers.get('Authorization')).toBe('Bearer viewer');
      request.flush({});
    }
    backend.verify();
  });

  it('announces an API failure and permits a retry', () => {
    const http = TestBed.inject(HttpClient);
    const backend = TestBed.inject(HttpTestingController);
    const error = vi.fn();
    http.get('/api/dashboard').subscribe({ error });
    backend.expectOne('/api/session').flush({ ready: true, openTasks: 12 });
    backend.expectOne('/api/dashboard').flush({}, { status: 503, statusText: 'Unavailable' });
    expect(error).toHaveBeenCalledOnce();
    expect(TestBed.inject(NotificationsService).message()).toContain('try again');
    http.get('/api/dashboard').subscribe();
    backend.expectOne('/api/dashboard').flush({});
    backend.verify();
  });
});
