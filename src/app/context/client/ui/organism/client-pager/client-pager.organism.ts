import { Component, computed, input, output } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { ClientPage } from '../../../domain/client';

/**
 * ClientPager closes the list of clients: which of them are shown out of how many and, when they
 * take more than one page, the buttons to move between pages.
 */
@Component({
  selector: 'app-client-pager',
  imports: [Icon],
  templateUrl: './client-pager.organism.html',
  host: { class: 'contents' },
})
export class ClientPager {
  /** The page shown. */
  readonly page = input.required<ClientPage>();
  /** Whether another page is loading; the buttons wait for it. */
  readonly loading = input(false);

  readonly previous = output();
  readonly next = output();

  protected readonly pageCount = computed(() => {
    const page = this.page();
    return Math.max(1, Math.ceil(page.total / page.pageSize));
  });

  /** The clients shown, counted from 1, out of all of them; null when there are none. */
  protected readonly range = computed(() => {
    const page = this.page();
    if (page.items.length === 0) {
      return null;
    }
    const first = (page.page - 1) * page.pageSize + 1;
    return { first, last: first + page.items.length - 1, total: page.total };
  });
}
