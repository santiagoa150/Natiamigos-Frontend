import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, model, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { debounced } from '../../../../../shared/ui/signal/debounced';
import { Client, ClientPage, compareByName, matchesSearch } from '../../../domain/client';
import { ClientRepository } from '../../../domain/client.repository';
import { InitialsPipe } from '../../pipe/initials.pipe';
import { PhonePipe } from '../../pipe/phone.pipe';
import { ClientForm } from '../client-form/client-form.organism';

const PAGE_SIZE = 8;

type PickerView = 'all' | 'selected';

/**
 * ClientPicker chooses the clients that take part in a natillera. It lists every client, page by
 * page and searchable by name or phone, with a checkbox each; the chosen ones can be reviewed apart.
 * Once the limit is reached no more can be checked. A missing client can be registered on the spot,
 * and it is chosen right away.
 */
@Component({
  selector: 'app-client-picker',
  imports: [NgTemplateOutlet, Icon, InitialsPipe, PhonePipe, ClientForm],
  templateUrl: './client-picker.organism.html',
})
export class ClientPicker {
  private readonly repository = inject(ClientRepository);

  /** The chosen clients, ordered by name. */
  readonly selected = model.required<readonly Client[]>();
  /** The most clients that can be chosen, or null while it is not known. */
  readonly limit = input<number | null>(null);
  readonly disabled = input(false);
  /** Id of the element that explains why the selection is not valid, for screen readers. */
  readonly describedBy = input<string | null>(null);

  protected readonly view = signal<PickerView>('all');
  protected readonly searchText = signal('');
  protected readonly search = debounced(
    computed(() => this.searchText().trim()),
    300,
  );
  protected readonly page = linkedSignal({
    source: () => [this.search(), this.view()],
    computation: () => 1,
  });
  protected readonly creating = signal(false);

  private readonly results = rxResource({
    params: () =>
      this.view() === 'all'
        ? { page: this.page(), pageSize: PAGE_SIZE, search: this.search() || undefined }
        : undefined,
    stream: ({ params }) => this.repository.search(params),
  });

  /** The last page received, kept on screen while the next one loads. */
  protected readonly shownPage = linkedSignal<ClientPage | undefined, ClientPage | undefined>({
    source: () => this.results.value(),
    computation: (page, previous) => page ?? previous?.value,
  });
  protected readonly loading = computed(() => this.results.isLoading());
  protected readonly failed = computed(() => this.results.error() !== undefined);

  protected readonly selectedIds = computed(() => new Set(this.selected().map(({ id }) => id)));
  protected readonly count = computed(() => this.selected().length);
  protected readonly full = computed(() => {
    const limit = this.limit();
    return limit !== null && this.count() >= limit;
  });
  protected readonly progress = computed(() => {
    const limit = this.limit();
    return limit ? Math.min(100, (this.count() / limit) * 100) : 0;
  });

  /** The chosen clients that match the search, for the "chosen" view. */
  protected readonly selectedShown = computed(() =>
    this.selected().filter((client) => matchesSearch(client, this.search())),
  );

  protected readonly pageCount = computed(() => {
    const page = this.shownPage();
    return page ? Math.max(1, Math.ceil(page.total / page.pageSize)) : 1;
  });

  protected toggle(client: Client): void {
    if (this.selectedIds().has(client.id)) {
      this.selected.update((clients) => clients.filter(({ id }) => id !== client.id));
    } else if (!this.full()) {
      this.add(client);
    }
  }

  protected removeAll(): void {
    this.selected.set([]);
  }

  /** A client registered from the picker is chosen right away, even past the limit. */
  protected onCreated(client: Client): void {
    this.creating.set(false);
    this.add(client);
    this.results.reload();
  }

  protected retry(): void {
    this.results.reload();
  }

  protected previousPage(): void {
    this.page.update((page) => Math.max(1, page - 1));
  }

  protected nextPage(): void {
    this.page.update((page) => Math.min(this.pageCount(), page + 1));
  }

  private add(client: Client): void {
    this.selected.update((clients) => [...clients, client].sort(compareByName));
  }
}
