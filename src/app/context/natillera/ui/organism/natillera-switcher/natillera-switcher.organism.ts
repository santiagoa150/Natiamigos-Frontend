import { Component, ElementRef, inject, input, output, signal } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { Natillera } from '../../../domain/natillera';
import { NatilleraLoadStatus } from '../../../app/natillera.store';

/**
 * NatilleraSwitcher shows which natillera the user is looking at and lets them switch to another
 * year. When no natillera is active and none was chosen, it names none and only offers the list.
 */
@Component({
  selector: 'app-natillera-switcher',
  imports: [Icon],
  templateUrl: './natillera-switcher.organism.html',
  host: {
    class: 'relative block',
    '(document:click)': 'closeOnOutsideClick($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
})
export class NatilleraSwitcher {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly natilleras = input.required<Natillera[]>();
  readonly selected = input<Natillera | null>(null);
  readonly status = input.required<NatilleraLoadStatus>();

  readonly selectYear = output<number>();
  readonly retry = output();

  protected readonly open = signal(false);

  protected choose(year: number): void {
    this.selectYear.emit(year);
    this.open.set(false);
  }

  protected closeOnOutsideClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}
