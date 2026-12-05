import { Pipe, PipeTransform } from '@angular/core';

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
});

@Pipe({ name: 'compactUsd' })
export class CompactUsdPipe implements PipeTransform {
  transform(value: number): string {
    return currency.format(value);
  }
}
