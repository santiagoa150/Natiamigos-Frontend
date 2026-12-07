import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../shared/domain/error/exception';
import { LedgerRow, ledgerRows, withAmount } from '../domain/consolidated';
import { ContributionRepository } from '../domain/contribution.repository';

export type ContributionSheetStatus = 'idle' | 'loading' | 'ready' | 'error';

/** What is happening with a cell: being saved, or its last change could not be saved. */
export type CellState = 'saving' | 'failed';

/**
 * SaveFailure is a change to a cell that could not be saved; the cell went back to its saved
 * amount.
 */
export interface SaveFailure {
  readonly name: string;
  readonly month: number;
  readonly statusCode: number;
}

const cellKey = (clientId: string, month: number): string => `${clientId}|${month}`;

/**
 * ContributionSheet is the ledger of the natillera being looked at: every client with what it
 * contributed each month. Each cell is saved on its own as soon as it changes; the sheet shows the
 * new amount right away and goes back to the saved one if it cannot be saved. Changes to the same
 * cell are sent one after the other, so the last one typed is the one kept.
 */
@Injectable()
export class ContributionSheet {
  private readonly repository = inject(ContributionRepository);

  private readonly natilleraId = signal<string | null>(null);
  private readonly source = rxResource({
    params: () => this.natilleraId() ?? undefined,
    stream: ({ params }) => this.repository.getConsolidated(params),
  });

  /** Changes from before the sheet was (re)loaded no longer touch it. */
  private generation = 0;
  /** The saved amount of the cells with changes on the way, to go back to if they fail. */
  private readonly saved = new Map<string, number | null>();
  /** The last change asked for each cell; only its answer decides what the cell shows. */
  private readonly latest = new Map<string, number>();
  private readonly queues = new Map<string, Promise<void>>();

  readonly status = computed<ContributionSheetStatus>(() => {
    if (this.natilleraId() === null) {
      return 'idle';
    }
    if (this.source.status() === 'error') {
      return 'error';
    }
    return this.source.hasValue() ? 'ready' : 'loading';
  });

  /** The clients of the natillera, ordered by name, with their amounts as the user sees them. */
  readonly rows = linkedSignal<LedgerRow[]>(() => {
    const consolidated = this.source.hasValue() ? this.source.value() : undefined;
    return consolidated && consolidated.natilleraId === this.natilleraId()
      ? ledgerRows(consolidated)
      : [];
  });

  private readonly cells = signal<ReadonlyMap<string, CellState>>(new Map());
  /** Whether some change is still being saved. */
  readonly saving = computed(() => [...this.cells().values()].includes('saving'));
  /** The last change that could not be saved, until dismissed. */
  readonly failure = signal<SaveFailure | null>(null);

  /** Shows the ledger of a natillera. */
  open(natilleraId: string): void {
    if (this.natilleraId() === natilleraId) {
      return;
    }
    this.forgetChanges();
    this.natilleraId.set(natilleraId);
  }

  /** Reads the ledger again from the API. */
  reload(): void {
    this.forgetChanges();
    this.source.reload();
  }

  cellState(clientId: string, month: number): CellState | null {
    return this.cells().get(cellKey(clientId, month)) ?? null;
  }

  /**
   * Changes the amount a client contributed in a month and saves it. Null (or nothing) leaves the
   * month without contribution. Nothing is sent if the amount does not change.
   */
  save(clientId: string, month: number, amount: number | null): void {
    const natilleraId = this.natilleraId();
    const row = this.rows().find((candidate) => candidate.clientId === clientId);
    if (natilleraId === null || !row) {
      return;
    }
    const shown = row.amounts[month - 1] ?? null;
    if (shown === amount) {
      return;
    }

    const key = cellKey(clientId, month);
    if (!this.saved.has(key)) {
      this.saved.set(key, shown);
    }
    const order = (this.latest.get(key) ?? 0) + 1;
    this.latest.set(key, order);
    const generation = this.generation;
    const isCurrent = () => generation === this.generation;
    const isLatest = () => isCurrent() && this.latest.get(key) === order;

    this.rows.update((rows) => withAmount(rows, clientId, month, amount));
    this.setCell(key, 'saving');

    const request =
      amount === null
        ? this.repository.clear(natilleraId, clientId, month)
        : this.repository.record(natilleraId, clientId, month, amount);
    const previous = this.queues.get(key) ?? Promise.resolve();
    const queued = previous
      .then(() => firstValueFrom(request, { defaultValue: undefined }))
      .then(
        () => {
          if (!isCurrent()) {
            return;
          }
          this.saved.set(key, amount);
          if (isLatest()) {
            this.saved.delete(key);
            this.setCell(key, null);
          }
        },
        (error: AppError) => {
          if (!isLatest()) {
            return;
          }
          const saved = this.saved.get(key) ?? null;
          this.saved.delete(key);
          this.rows.update((rows) => withAmount(rows, clientId, month, saved));
          this.setCell(key, 'failed');
          this.failure.set({ name: row.name, month, statusCode: error?.statusCode ?? 0 });
        },
      );
    this.queues.set(key, queued);
    void queued.finally(() => {
      if (this.queues.get(key) === queued) {
        this.queues.delete(key);
      }
    });
  }

  private setCell(key: string, state: CellState | null): void {
    this.cells.update((cells) => {
      const next = new Map(cells);
      if (state) {
        next.set(key, state);
      } else {
        next.delete(key);
      }
      return next;
    });
  }

  private forgetChanges(): void {
    this.generation++;
    this.saved.clear();
    this.latest.clear();
    this.queues.clear();
    this.cells.set(new Map());
    this.failure.set(null);
  }
}
