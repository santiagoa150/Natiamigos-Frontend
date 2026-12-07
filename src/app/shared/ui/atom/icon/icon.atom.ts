import { Component, computed, input } from '@angular/core';
import { FALLBACK_ICON, ICONS } from './icon.registry';

/**
 * Icon renders an icon from the registry as an inline SVG. It inherits the text color (currentColor)
 * and is decorative (aria-hidden) unless a `label` is given.
 */
@Component({
  selector: 'app-icon',
  templateUrl: './icon.atom.html',
  host: { class: 'inline-flex shrink-0' },
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input(20);
  readonly strokeWidth = input(2);
  readonly label = input<string>();

  protected readonly nodes = computed(() => ICONS[this.name()] ?? ICONS[FALLBACK_ICON]);
}
