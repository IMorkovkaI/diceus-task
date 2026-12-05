import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const paths: Record<string, string> = {
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1z',
  accounts: 'M3 6c0-4 18-4 18 0s-18 4-18 0m0 0v12c0 4 18 4 18 0V6M3 12c0 4 18 4 18 0',
  users: 'M16 21v-2a6 6 0 0 0-12 0v2m6-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8m7 1c3 0 5 3 5 6v2m-5-17a4 4 0 0 1 0 8',
  file: 'M6 3h8l5 5v13H6zM14 3v6h5M3 12h10m-3-3 3 3-3 3',
  building: 'M3 21h18M5 21V3h9v18m0-14h5v14M8 7h3m-3 4h3m-3 4h3',
  target: 'M21 12a9 9 0 1 1-9-9m4 8a4.5 4.5 0 1 1-5-4m1 5 7-7m0-3v4h4',
  key: 'M14 4a5 5 0 1 1-1 8L5 21H2v-3l8-8a5 5 0 0 1 4-6zm3 3h.01',
  'arrow-left': 'M20 12H4m7-7-7 7 7 7', 'arrow-right': 'M4 12h16m-7-7 7 7-7 7',
  'arrow-up': 'M12 20V4m-7 7 7-7 7 7', 'arrow-down': 'M12 4v16m-7-7 7 7 7-7',
  'chevron-right': 'm9 5 7 7-7 7', 'chevron-down': 'm5 9 7 7 7-7',
  search: 'M16 16l5 5m-3-11a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  more: 'M12 5h.01M12 12h.01M12 19h.01', close: 'm6 6 12 12M18 6 6 18',
  check: 'm4 12 5 5L20 6', plus: 'M12 5v14m-7-7h14',
  ship: 'M3 17l-2-5 11-4 11 4-2 5M6 10V4h12v6M12 8v9M2 20q3 2 5 0 3 2 5 0 3 2 5 0 3 2 5 0',
  shield: 'M12 2l9 4v6c0 5-6 9-9 10-3-1-9-5-9-10V6z',
  umbrella: 'M2 13a10 10 0 0 1 20 0c-2-2-4-2-6 0-3-2-5-2-8 0-2-2-4-2-6 0zm10 0v6a2 2 0 0 0 4 0',
  briefcase: 'M3 6h18v14H3zM8 6V3h8v3M3 11q9 5 18 0m-9 1v3',
  heart: 'M20 4c-3-2-6-1-8 2-2-3-5-4-8-2-6 4-1 11 8 17 9-6 14-13 8-17z',
  truck: 'M2 5h12v12H2zM14 9h4l4 4v4h-8m-7 1a2 2 0 1 1-4 0 2 2 0 0 1 4 0m14 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  trend: 'm2 17 6-7 5 4 8-10m-6 0h6v6',
  sparkles: 'm12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z',
  paperclip: 'm9 13 7-7a3 3 0 0 1 4 4L9 21a5 5 0 0 1-7-7L14 2m3 5L6 18',
  download: 'M12 2v13m-5-5 5 5 5-5M3 17v4h18v-4',
  info: 'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20zm0-11v6m0-10h.01',
};

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" [attr.stroke-width]="name() === 'more' ? 3.5 : 1.65" stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true" focusable="false"><path [attr.d]="path()" /></svg>`,
  styles: ':host { display: inline-flex; flex: none; vertical-align: middle; }',
})
export class IconComponent {
  readonly name = input.required<string>();
  readonly size = input(20);
  protected readonly path = computed(() => paths[this.name()] ?? paths['info']);
}
