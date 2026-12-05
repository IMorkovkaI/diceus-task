import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '../../../shared/icon.component';
import { Factor } from '../data-access/account.models';

@Component({
  selector: 'app-winnability-factors',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './winnability-factors.html',
  styleUrl: './winnability-factors.scss',
})
export class WinnabilityFactors {
  readonly increasing = input.required<Factor[]>();
  readonly decreasing = input.required<Factor[]>();
  protected readonly Math = Math;
}
