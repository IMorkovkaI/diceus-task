import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { NotificationsService } from './core/notifications.service';
import { Role, SessionService } from './core/session.service';
import { WorkspaceEvents } from './core/workspace-events.service';
import { IconComponent } from './shared/icon.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, ReactiveFormsModule, IconComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closeRoles(true)', '(document:click)': 'onDocumentClick($event)' },
})
export class App {
  private readonly router = inject(Router);
  protected readonly session = inject(SessionService);
  protected readonly notices = inject(NotificationsService);
  private readonly events = inject(WorkspaceEvents);
  private readonly url = toSignal(this.router.events.pipe(
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    map(event => event.urlAfterRedirects),
  ), { initialValue: this.router.url });
  protected readonly isAccount = computed(() => this.url().startsWith('/accounts/'));
  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly roleOpen = signal(false);
  protected readonly roleRoot = viewChild<ElementRef<HTMLElement>>('roleRoot');
  protected readonly roleButton = viewChild<ElementRef<HTMLButtonElement>>('roleButton');
  protected readonly navStrip = viewChild<ElementRef<HTMLElement>>('navStrip');

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => {
        this.search.setValue(this.router.parseUrl(this.router.url).queryParams['q'] ?? '');
        this.roleOpen.set(false);
      });
    effect((onCleanup) => {
      const revision = this.events.queueRevision();
      const request = this.session.ready(revision > 0).subscribe({ error: () => this.notices.show('The workspace could not load your session. Retry in the current screen.') });
      onCleanup(() => request.unsubscribe());
    });
  }

  protected searchAccounts(event: Event): void {
    event.preventDefault();
    void this.router.navigate(['/dashboard'], {
      queryParams: { q: this.search.value.trim() || null, page: null },
      queryParamsHandling: this.isAccount() ? 'replace' : 'merge', fragment: 'my-accounts',
    });
  }

  protected setRole(role: Role): void {
    this.session.setRole(role);
    this.closeRoles(true);
    const editor = this.router.url.match(/^\/accounts\/([^/?#]+)\/policies\//);
    if (role === 'viewer' && editor) void this.router.navigate(['/accounts', editor[1]]);
  }

  protected closeRoles(restoreFocus: boolean): void {
    if (!this.roleOpen()) return;
    this.roleOpen.set(false);
    if (restoreFocus) this.roleButton()?.nativeElement.focus();
  }

  protected onDocumentClick(event: Event): void {
    if (this.roleOpen() && event.target instanceof Node && !this.roleRoot()?.nativeElement.contains(event.target)) this.closeRoles(false);
  }

  protected scrollNav(direction: number): void {
    this.navStrip()?.nativeElement.scrollBy({ left: direction * 280, behavior: 'smooth' });
  }
}
