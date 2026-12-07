import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom, tap } from 'rxjs';
import { Natillera, NatilleraDraft } from '../domain/natillera';
import { NatilleraRepository } from '../domain/natillera.repository';

export type NatilleraLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * NatilleraStore loads the natilleras once and keeps which one the user is looking at. It starts on
 * the active natillera, if there is one; the user can switch to a finished one.
 */
@Injectable({ providedIn: 'root' })
export class NatilleraStore {
  private readonly repository = inject(NatilleraRepository);

  private readonly natilleras = signal<Natillera[]>([]);
  private readonly selectedYear = signal<number | null>(null);
  private pending: Promise<void> | null = null;

  readonly status = signal<NatilleraLoadStatus>('idle');

  /** Every natillera, from the most recent year to the oldest. */
  readonly all = this.natilleras.asReadonly();

  /** The natillera in progress (ACTIVE), or null when there is none. */
  readonly current = computed<Natillera | null>(
    () => this.natilleras().find((natillera) => natillera.status === 'ACTIVE') ?? null,
  );

  /**
   * The natillera the user is looking at: the one chosen, or else the current one. Null when no
   * natillera is active and the user has not chosen one.
   */
  readonly selected = computed<Natillera | null>(
    () =>
      this.natilleras().find((natillera) => natillera.year === this.selectedYear()) ??
      this.current(),
  );

  /** The most recent finished natillera: the one a new natillera can start from. */
  readonly latestFinished = computed<Natillera | null>(
    () => this.natilleras().find((natillera) => natillera.status === 'FINISHED') ?? null,
  );

  /** The year a new natillera should be for: this year, or the one after the latest natillera. */
  readonly suggestedYear = computed(() => {
    const latestYear = this.natilleras()[0]?.year ?? 0;
    return Math.max(new Date().getFullYear(), latestYear + 1);
  });

  /** Whether the user is looking at a natillera other than the current one. */
  readonly isViewingOther = computed(() => {
    const selected = this.selected();
    return selected !== null && selected.id !== this.current()?.id;
  });

  /**
   * Loads the natilleras. Concurrent calls share the same request; once loaded, only `force` reloads.
   */
  load(force = false): Promise<void> {
    if (this.status() === 'ready' && !force) {
      return Promise.resolve();
    }
    this.pending ??= (async () => {
      this.status.set('loading');
      try {
        const natilleras = await firstValueFrom(this.repository.getAll());
        this.natilleras.set([...natilleras].sort((a, b) => b.year - a.year));
        this.status.set('ready');
      } catch {
        this.status.set('error');
      } finally {
        this.pending = null;
      }
    })();
    return this.pending;
  }

  /**
   * Starts a natillera. Once created it is the current one, so the user is taken back to it.
   */
  create(draft: NatilleraDraft): Observable<Natillera> {
    return this.repository.create(draft).pipe(
      tap((natillera) => {
        this.natilleras.update((natilleras) =>
          [...natilleras, natillera].sort((a, b) => b.year - a.year),
        );
        this.selectedYear.set(null);
      }),
    );
  }

  /**
   * Adds a client to the current natillera. Only that client is marked once saved, so answers that
   * arrive out of order do not undo other changes made meanwhile.
   */
  addClient(clientId: string): Observable<Natillera> {
    return this.repository.addClientToActive(clientId).pipe(tap(() => this.clientJoined(clientId)));
  }

  /** Removes a client from the current natillera; like addClient, only that client is unmarked. */
  removeClient(clientId: string): Observable<Natillera> {
    return this.repository
      .removeClientFromActive(clientId)
      .pipe(tap(() => this.changeCurrentClients((ids) => ids.filter((id) => id !== clientId))));
  }

  /** Marks a client that joined the current natillera somewhere else, e.g. when it was registered. */
  clientJoined(clientId: string): void {
    this.changeCurrentClients((ids) => (ids.includes(clientId) ? ids : [...ids, clientId]));
  }

  private changeCurrentClients(change: (ids: readonly string[]) => readonly string[]): void {
    this.natilleras.update((natilleras) =>
      natilleras.map((natillera) =>
        natillera.status === 'ACTIVE'
          ? { ...natillera, clientIds: change(natillera.clientIds) }
          : natillera,
      ),
    );
  }

  /** Whether a natillera already exists for the given year. */
  hasYear(year: number): boolean {
    return this.natilleras().some((natillera) => natillera.year === year);
  }

  select(year: number): void {
    this.selectedYear.set(year);
  }

  /** Goes back to the current natillera (or to none, if no natillera is active). */
  showCurrent(): void {
    this.selectedYear.set(null);
  }

  reset(): void {
    this.natilleras.set([]);
    this.selectedYear.set(null);
    this.status.set('idle');
  }
}
