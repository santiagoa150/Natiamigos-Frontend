import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { rxResource } from '@angular/core/rxjs-interop';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { debounced } from '../../../../../shared/ui/signal/debounced';
import { NatilleraStore } from '../../../../natillera/app/natillera.store';
import { NATILLERA_MODULE } from '../../../../natillera/domain/natillera';
import { CONSOLIDATED_MODULE } from '../../../../contribution/domain/consolidated';
import { SystemModuleStore } from '../../../../system-module/app/system-module.store';
import { ClientDirectory } from '../../../app/client-directory';
import { Client, ClientPage } from '../../../domain/client';
import {
  ClientList,
  ClientListExporter,
  ClientListPrinter,
} from '../../../domain/client-list-exporter';
import { ClientRepository } from '../../../domain/client.repository';
import { AppError } from '../../../../../shared/domain/error/exception';
import { ClientForm, NatilleraToJoin } from '../../organism/client-form/client-form.organism';
import { InitialsPipe } from '../../pipe/initials.pipe';
import { PhonePipe } from '../../pipe/phone.pipe';
import { ErrorReporter } from '../../../../../shared/domain/error/error-reporter';

/** The API's code for a client that cannot leave the natillera because it already has contributions. */
const CLIENT_HAS_CONTRIBUTIONS = 'CLIENT_HAS_CONTRIBUTIONS';

/** Value of the natillera filter that lists every client. */
const ALL_CLIENTS = 'todos';
const PAGE_SIZE = 20;

/**
 * ClientsPage lists the clients page by page, searchable by name or phone. By default it shows the
 * clients of the natillera the user is looking at (the one chosen in the top bar); a toggle switches
 * to every client. Clients are registered (and, if asked, added to the active
 * natillera) and edited here, and the list of a natillera can be downloaded as an Excel file or
 * printed (or saved as PDF). While the active natillera is filtered, its clients can be chosen with
 * a checkbox each, saved one by one.
 */
@Component({
  selector: 'app-clients-page',
  imports: [Icon, RouterLink, ClientForm, InitialsPipe, PhonePipe],
  templateUrl: './clients.page.html',
})
export class ClientsPage {
  private readonly repository = inject(ClientRepository);
  private readonly modules = inject(SystemModuleStore);
  private readonly directory = inject(ClientDirectory);
  private readonly exporter = inject(ClientListExporter);
  private readonly printer = inject(ClientListPrinter);
  private readonly reporter = inject(ErrorReporter);
  protected readonly natilleras = inject(NatilleraStore);

  protected readonly ALL_CLIENTS = ALL_CLIENTS;

  /** Only roles with the NATILLERA module can see the natilleras to filter by. */
  protected readonly canFilterByNatillera = computed(() =>
    this.modules.isEnabled(NATILLERA_MODULE),
  );

  /**
   * The natillera chosen in the top bar. Its id is compared, not the natillera itself, so changing
   * its clients does not reset the filter.
   */
  private readonly defaultFilter = computed(
    () => (this.canFilterByNatillera() ? this.natilleras.selected()?.id : undefined) ?? ALL_CLIENTS,
  );

  /**
   * The natillera whose clients are listed, or ALL_CLIENTS. The natillera is always the one chosen
   * in the top bar: choosing another one there lists its clients again.
   */
  protected readonly filter = linkedSignal(() => this.defaultFilter());
  protected readonly filterNatillera = computed(
    () => this.natilleras.all().find(({ id }) => id === this.filter()) ?? null,
  );

  protected readonly searchText = signal('');
  protected readonly search = debounced(
    computed(() => this.searchText().trim()),
    300,
  );
  /** The active natillera, if the user can see the natilleras. */
  protected readonly currentNatillera = computed(() =>
    this.canFilterByNatillera() ? this.natilleras.current() : null,
  );

  /**
   * Whether the clients of the active natillera are being chosen: every client is listed with a
   * checkbox. It ends when the filter changes.
   */
  protected readonly managing = linkedSignal({ source: this.filter, computation: () => false });

  /** The clients of the active natillera can be chosen only while it is the one filtered. */
  protected readonly canManage = computed(() => {
    const current = this.currentNatillera();
    return current !== null && this.filter() === current.id;
  });

  protected readonly page = linkedSignal({
    source: () => [this.filter(), this.search(), this.managing()],
    computation: () => 1,
  });

  /** The clients wait for the natilleras, so they are not listed twice with different filters. */
  private readonly ready = computed(
    () =>
      !this.canFilterByNatillera() ||
      this.natilleras.status() === 'ready' ||
      this.natilleras.status() === 'error',
  );

  private readonly clients = rxResource({
    params: () => {
      if (!this.ready()) {
        return undefined;
      }
      const filter = this.filter();
      return {
        page: this.page(),
        pageSize: PAGE_SIZE,
        search: this.search() || undefined,
        natilleraId: filter === ALL_CLIENTS || this.managing() ? undefined : filter,
      };
    },
    stream: ({ params }) => this.repository.search(params),
  });

  /** The last page received, kept on screen while the next one loads. */
  protected readonly shownPage = linkedSignal<ClientPage | undefined, ClientPage | undefined>({
    source: () => this.clients.value(),
    computation: (page, previous) => page ?? previous?.value,
  });
  protected readonly loading = computed(() => this.clients.isLoading());
  protected readonly failed = computed(() => this.clients.error() !== undefined);

  protected readonly pageCount = computed(() => {
    const page = this.shownPage();
    return page ? Math.max(1, Math.ceil(page.total / page.pageSize)) : 1;
  });
  protected readonly range = computed(() => {
    const page = this.shownPage();
    if (!page || page.items.length === 0) {
      return null;
    }
    const first = (page.page - 1) * page.pageSize + 1;
    return { first, last: first + page.items.length - 1, total: page.total };
  });

  /** Clients of the active natillera, marked when every client is listed. */
  protected readonly currentClientIds = computed(
    () => new Set(this.natilleras.current()?.clientIds ?? []),
  );

  /** A new client can join the active natillera, if there is one. */
  protected readonly natilleraToJoin = computed<NatilleraToJoin | null>(() => {
    const current = this.currentNatillera();
    return current
      ? { year: current.year, full: current.clientIds.length >= current.clientLimit }
      : null;
  });

  /** Clients being added (true) to or removed (false) from the active natillera, by id. */
  protected readonly membershipChanges = signal<ReadonlyMap<string, boolean>>(new Map());
  /** The last change to the active natillera's clients that could not be saved. */
  protected readonly membershipError = signal<{
    readonly name: string;
    readonly adding: boolean;
    readonly statusCode: number;
    readonly code?: string;
  } | null>(null);

  /** The last client that could not leave the active natillera because it already has contributions. */
  protected readonly blockedByContributions = computed(
    () => this.membershipError()?.code === CLIENT_HAS_CONTRIBUTIONS,
  );
  /** Whether the user can open the consolidated, where contributions are deleted. */
  protected readonly canSeeConsolidated = computed(() =>
    this.modules.isEnabled(CONSOLIDATED_MODULE),
  );

  /** Why the last change to the active natillera's clients could not be saved. */
  protected readonly membershipErrorMessage = computed(() => {
    const failure = this.membershipError();
    if (!failure) {
      return null;
    }
    const { name, adding, statusCode, code } = failure;
    if (code === CLIENT_HAS_CONTRIBUTIONS) {
      const year = this.currentNatillera()?.year ?? '';
      return $localize`:@@clients.page.member.error.hasContributions:No pudimos quitar a ${name}:NAME: de la natillera ${year}:YEAR: porque ya tiene abonos registrados en ella. Para quitarlo, primero borra sus abonos en el consolidado.`;
    }
    switch (statusCode) {
      case 409:
        return adding
          ? $localize`:@@clients.page.member.error.full:No pudimos agregar a ${name}:NAME:: la natillera ya no tiene cupo o ya no está activa. Recarga la página.`
          : $localize`:@@clients.page.member.error.last:No pudimos quitar a ${name}:NAME:: la natillera necesita al menos un cliente o ya no está activa. Recarga la página.`;
      case 404:
        return $localize`:@@clients.page.member.error.notFound:No pudimos agregar a ${name}:NAME:: ya no existe. Recarga la página.`;
      case 403:
        return $localize`:@@clients.page.member.error.forbidden:Tu rol no tiene permiso para cambiar los clientes de la natillera.`;
      case 0:
      case 408:
        return $localize`:@@clients.page.member.error.network:No pudimos guardar el cambio de ${name}:NAME:. Revisa tu conexión e inténtalo de nuevo.`;
      default:
        return $localize`:@@clients.page.member.error.unknown:No pudimos guardar el cambio de ${name}:NAME:. Inténtalo de nuevo en unos minutos.`;
    }
  });

  /** How many clients the active natillera has, counting the changes being saved. */
  protected readonly memberCount = computed(() => {
    let count = this.currentNatillera()?.clientIds.length ?? 0;
    for (const adding of this.membershipChanges().values()) {
      count += adding ? 1 : -1;
    }
    return count;
  });
  protected readonly canAddMember = computed(
    () => this.memberCount() < (this.currentNatillera()?.clientLimit ?? 0),
  );
  /** A natillera keeps at least one client. */
  protected readonly canRemoveMember = computed(() => this.memberCount() > 1);

  protected readonly creating = signal(false);
  /** The client whose name and phone are being edited, if any. */
  protected readonly editingId = signal<string | null>(null);
  /** The last change saved, to confirm it to the user. */
  protected readonly notice = signal<{
    readonly kind: 'created' | 'joined' | 'updated';
    readonly name: string;
  } | null>(null);

  /** What is being done with the filtered natillera's list, if anything. */
  protected readonly listAction = signal<'download' | 'print' | null>(null);
  protected readonly listActionFailed = signal<'download' | 'print' | null>(null);

  /**
   * Downloads every client of the filtered natillera (not only this page, and whatever the search)
   * as an Excel file.
   */
  protected downloadList(): Promise<void> {
    return this.withClientList('download', (list) => this.exporter.export(list));
  }

  /** Prints every client of the filtered natillera; the print dialog can also save it as PDF. */
  protected printList(): Promise<void> {
    return this.withClientList('print', (list) => this.printer.print(list));
  }

  private async withClientList(
    action: 'download' | 'print',
    use: (list: ClientList) => Promise<void>,
  ): Promise<void> {
    const natillera = this.filterNatillera();
    if (!natillera || this.listAction()) {
      return;
    }
    this.listAction.set(action);
    this.listActionFailed.set(null);
    try {
      const clients = await firstValueFrom(this.directory.allOfNatillera(natillera.id));
      await use({
        natilleraYear: natillera.year,
        natilleraActive: natillera.status === 'ACTIVE',
        clientLimit: natillera.clientLimit,
        clients,
        generatedAt: new Date(),
      });
    } catch (error) {
      this.reporter.error('ClientsPage', `The client list could not be used (${action}).`, error);
      this.listActionFailed.set(action);
    } finally {
      this.listAction.set(null);
    }
  }

  protected selectFilter(value: string): void {
    this.filter.set(value);
  }

  protected startCreating(): void {
    this.notice.set(null);
    this.editingId.set(null);
    this.creating.set(true);
  }

  protected detailLabel(client: Client): string {
    const name = client.name;
    return $localize`:@@clients.page.detail:Ver el detalle de ${name}:NAME:`;
  }

  protected editLabel(client: Client): string {
    return $localize`:@@clients.page.edit:Editar a ${client.name}:NAME:`;
  }

  protected startEditing(client: Client): void {
    this.notice.set(null);
    this.creating.set(false);
    this.editingId.set(client.id);
  }

  /** The list is read again: a new name can move the client to another page. */
  protected onUpdated(client: Client): void {
    this.editingId.set(null);
    this.notice.set({ kind: 'updated', name: client.name });
    this.clients.reload();
  }

  /** The new client joined the active natillera, so its count and its list include it. */
  protected onJoined(client: Client): void {
    this.natilleras.clientJoined(client.id);
  }

  /**
   * The list that shows the new client is opened: the active natillera's, if it joined it, or else
   * every client.
   */
  protected onCreated(client: Client): void {
    const current = this.currentNatillera();
    const joined = current?.clientIds.includes(client.id) ?? false;
    this.creating.set(false);
    this.notice.set({ kind: joined ? 'joined' : 'created', name: client.name });
    if (!this.managing()) {
      if (joined && current) {
        // The top bar goes back to the active natillera, so the filter can show its clients.
        this.natilleras.showCurrent();
        this.filter.set(current.id);
      } else {
        this.filter.set(ALL_CLIENTS);
      }
    }
    this.searchText.set('');
    this.clients.reload();
  }

  protected startManaging(): void {
    this.notice.set(null);
    this.editingId.set(null);
    this.membershipError.set(null);
    this.managing.set(true);
  }

  /** The natillera's list is read again, with the clients just chosen. */
  protected finishManaging(): void {
    this.managing.set(false);
    this.membershipError.set(null);
    this.clients.reload();
  }

  /** Whether the client takes part in the active natillera, or is about to. */
  protected isMember(client: Client): boolean {
    return this.membershipChanges().get(client.id) ?? this.currentClientIds().has(client.id);
  }

  protected memberLabel(client: Client): string {
    return $localize`:@@clients.page.memberLabel:${client.name}:NAME: participa en la natillera`;
  }

  /** Adds the client to the active natillera, or removes it, right away. */
  protected toggleMember(client: Client, adding: boolean): void {
    if (this.membershipChanges().has(client.id)) {
      return;
    }
    this.membershipError.set(null);
    this.membershipChanges.update((changes) => new Map(changes).set(client.id, adding));
    const request = adding
      ? this.natilleras.addClient(client.id)
      : this.natilleras.removeClient(client.id);
    const done = () =>
      this.membershipChanges.update((changes) => {
        const next = new Map(changes);
        next.delete(client.id);
        return next;
      });
    request.subscribe({
      next: done,
      error: (error: AppError) => {
        done();
        this.membershipError.set({
          name: client.name,
          adding,
          statusCode: error.statusCode,
          code: error.code,
        });
      },
    });
  }

  protected retry(): void {
    this.clients.reload();
  }

  protected previousPage(): void {
    this.page.update((page) => Math.max(1, page - 1));
  }

  protected nextPage(): void {
    this.page.update((page) => Math.min(this.pageCount(), page + 1));
  }
}
