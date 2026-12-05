import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { fireEvent, render, screen } from '@testing-library/angular';
import { App } from './app';
import { apiInterceptor } from './core/api.interceptor';
import { SessionService } from './core/session.service';

describe('Workspace shell', () => {
  beforeEach(() => localStorage.removeItem('diceus-role'));

  async function shell() {
    const view = await render(App, { providers: [provideRouter([]), provideHttpClient(withInterceptors([apiInterceptor])), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/session').flush({ ready: true, openTasks: 12 });
    view.fixture.detectChanges();
    return { view, http };
  }

  it('shows the signed-in user’s open task count and Dashboard navigation', async () => {
    await shell();
    expect(screen.getByText('You have 12 open tasks.')).toBeTruthy();
    expect(screen.getByRole('link', { name: /^Dashboard$/ }).getAttribute('aria-current')).toBe('page');
  });

  it('lets a reviewer switch roles from the profile menu', async () => {
    const { view } = await shell();
    fireEvent.click(screen.getByRole('button', { name: /profile and demo role/i }));
    view.fixture.detectChanges();
    fireEvent.click(screen.getByRole('radio', { name: 'Viewer' }));
    view.fixture.detectChanges();
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Viewer' }).checked).toBe(true);
    expect(TestBed.inject(SessionService).canEdit()).toBe(false);
    expect(localStorage.getItem('diceus-role')).toBe('viewer');
  });
});
