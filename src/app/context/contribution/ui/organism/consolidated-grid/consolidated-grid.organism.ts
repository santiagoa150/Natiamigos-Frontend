import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import {
  NumberFormat,
  caretAfterClean,
  cleanNumber,
  formatNumber,
} from '../../../../../shared/ui/atom/number-input/number-input.format';
import { Natillera } from '../../../../natillera/domain/natillera';
import { ContributionSheet } from '../../../app/contribution-sheet';
import {
  LedgerRow,
  MAX_CONTRIBUTION_AMOUNT,
  MONTHS,
  currentMonth,
  monthTotals,
  parsePastedAmount,
  pastedCells,
  rowTotal,
  searchable,
} from '../../../domain/consolidated';
import { MONTH_NAMES } from '../../month-names';
import { PesosPipe } from '../../pipe/pesos.pipe';

/** How amounts are typed: whole pesos with their thousands grouped, e.g. "1.500.000". */
const AMOUNT_FORMAT: NumberFormat = { decimals: 0, grouping: true, maxIntegerDigits: 10 };

/** A cell of the sheet: a client and a month. */
interface Cell {
  readonly clientId: string;
  readonly month: number;
}

/** A cell being typed in, with what has been typed so far. */
interface CellEdit extends Cell {
  readonly text: string;
  /** Whether the text is selected, so the next key typed replaces it. */
  readonly selected: boolean;
}

/**
 * ConsolidatedGrid is the ledger of the {@link ContributionSheet} provided by the page, laid out
 * like the sheet the natillera kept in Excel: a row per client, a column per month from January to
 * November, and the totals of each client and each month. Each amount is typed straight into its
 * cell and saved on its own when leaving it; the arrows, Enter and Tab move around like in a
 * spreadsheet, and blocks of cells can be copied and pasted, also from Excel. A finished natillera
 * can only be read.
 */
@Component({
  selector: 'app-consolidated-grid',
  imports: [Icon, RouterLink, PesosPipe],
  templateUrl: './consolidated-grid.organism.html',
  // The alert and the sheet are laid out by the page, as its own children.
  host: { class: 'contents' },
})
export class ConsolidatedGrid {
  private readonly injector = inject(Injector);
  protected readonly sheet = inject(ContributionSheet);

  readonly natillera = input.required<Natillera>();
  /** The text the clients are searched by; the totals count every client anyway. */
  readonly search = input('');
  /** The day the running month is judged against; today by default. */
  readonly today = input<Date>(new Date());
  /** Emits each time a change typed here is sent to be saved. */
  readonly edited = output();

  private readonly grid = viewChild<ElementRef<HTMLElement>>('grid');

  protected readonly MONTHS = MONTHS;
  protected readonly MONTH_NAMES = MONTH_NAMES;
  protected readonly rowTotal = rowTotal;

  /** Only the contributions of the active natillera can change. */
  protected readonly editable = computed(() => this.natillera().status === 'ACTIVE');
  protected readonly minimum = computed(() => this.natillera().minimumMonthlyContribution);
  /** The month running today, when the natillera is this year's. */
  protected readonly runningMonth = computed(() =>
    currentMonth(this.natillera().year, this.today()),
  );

  protected readonly searchText = computed(() => this.search().trim());
  private readonly searchKey = computed(() => searchable(this.search()));
  /** The clients shown: those whose name matches the search. */
  protected readonly visibleRows = computed(() => {
    const rows = this.sheet.rows();
    const search = this.searchKey();
    return search ? rows.filter((row) => searchable(row.name).includes(search)) : rows;
  });

  /** The totals count every client, whatever the search. */
  protected readonly totals = computed(() => monthTotals(this.sheet.rows()));
  protected readonly grandTotal = computed(() =>
    this.totals().reduce((total, amount) => total + amount, 0),
  );

  // Another natillera starts with nothing selected, copied or being typed.
  private readonly natilleraId = computed(() => this.natillera().id);
  /** The selected cell. */
  protected readonly active = linkedSignal<string, Cell | null>({
    source: this.natilleraId,
    computation: () => null,
  });
  /** The cell copied with Ctrl+C, marked until Esc or until typing in a cell. */
  protected readonly copied = linkedSignal<string, Cell | null>({
    source: this.natilleraId,
    computation: () => null,
  });
  /** The cell being typed in, if any. */
  protected readonly editing = linkedSignal<string, CellEdit | null>({
    source: this.natilleraId,
    computation: () => null,
  });
  /** An amount typed that is larger than the API accepts. */
  protected readonly tooLarge = linkedSignal({
    source: this.natilleraId,
    computation: () => false,
  });

  /** Whether the cell being clicked was already selected; focusing it on press selects it. */
  private pressedSelected = false;

  protected isActive(row: LedgerRow, month: number): boolean {
    const active = this.active();
    return active?.clientId === row.clientId && active.month === month;
  }

  protected isEditing(row: LedgerRow, month: number): boolean {
    const editing = this.editing();
    return editing?.clientId === row.clientId && editing.month === month;
  }

  protected isCopied(row: LedgerRow, month: number): boolean {
    const copied = this.copied();
    return copied?.clientId === row.clientId && copied.month === month;
  }

  /** Only one cell is reached with Tab: the selected one, or else the first. */
  protected isTabStop(row: LedgerRow, month: number): boolean {
    const active = this.active();
    if (active && this.visibleRows().some(({ clientId }) => clientId === active.clientId)) {
      return active.clientId === row.clientId && active.month === month;
    }
    return row === this.visibleRows()[0] && month === 1;
  }

  protected isBelowMinimum(amount: number | null): boolean {
    return amount !== null && amount < this.minimum();
  }

  protected cellLabel(row: LedgerRow, month: number): string {
    const amount = row.amounts[month - 1];
    const name = row.name;
    const monthName = MONTH_NAMES[month - 1];
    return amount === null
      ? $localize`:@@consolidated.cell.empty:${name}:NAME:, ${monthName}:MONTH:: sin abono`
      : $localize`:@@consolidated.cell.amount:${name}:NAME:, ${monthName}:MONTH:: ${formatNumber(amount, AMOUNT_FORMAT)}:AMOUNT: pesos`;
  }

  protected detailLabel(row: LedgerRow): string {
    const name = row.name;
    return $localize`:@@consolidated.detail:Ver el detalle de ${name}:NAME:`;
  }

  protected belowMinimumTitle(): string {
    const minimum = formatNumber(this.minimum(), AMOUNT_FORMAT);
    return $localize`:@@consolidated.cell.belowMinimum:Por debajo del mínimo mensual ($ ${minimum}:MINIMUM:)`;
  }

  protected onCellPress(event: MouseEvent, row: LedgerRow, month: number): void {
    this.pressedSelected = this.isActive(row, month);
    if (this.pressedSelected) {
      // The cell already has the focus. Without this, a double click would select a word in the
      // field that replaces it, leaving the caret in the middle of the amount.
      event.preventDefault();
    }
  }

  /** A click selects a cell; a click on the selected cell starts typing in it. */
  protected onCellClick(row: LedgerRow, month: number): void {
    if (this.pressedSelected) {
      this.startEditing(row, month);
    } else {
      this.active.set({ clientId: row.clientId, month });
    }
    this.pressedSelected = false;
  }

  protected onCellKeydown(event: KeyboardEvent, row: LedgerRow, month: number): void {
    // Keys typed before the field of the cell being edited shows up belong to it.
    const editing = this.editing();
    if (editing) {
      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        const text = editing.selected ? event.key : editing.text + event.key;
        this.editing.set({
          ...editing,
          text: cleanNumber(text, AMOUNT_FORMAT).text,
          selected: false,
        });
        return;
      }
      return this.onEditKeydown(event, row, month);
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    switch (event.key) {
      case 'ArrowUp':
        return this.moveBy(event, row, month, -1, 0);
      case 'ArrowDown':
        return this.moveBy(event, row, month, 1, 0);
      case 'ArrowLeft':
        return this.moveBy(event, row, month, 0, -1);
      case 'ArrowRight':
        return this.moveBy(event, row, month, 0, 1);
      case 'Tab':
        return this.moveBy(event, row, month, 0, event.shiftKey ? -1 : 1);
      case 'Home':
        return this.moveBy(event, row, month, 0, 1 - month);
      case 'End':
        return this.moveBy(event, row, month, 0, MONTHS.length - month);
      case 'Enter':
      case 'F2':
        event.preventDefault();
        return this.startEditing(row, month);
      case 'Escape':
        this.copied.set(null);
        return;
      case 'Delete':
      case 'Backspace':
        event.preventDefault();
        if (this.editable()) {
          this.saveCell(row.clientId, month, null);
        }
        return;
    }
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      this.startEditing(row, month, event.key);
    }
  }

  /** Ctrl+C on a cell copies its amount, as plain digits so any spreadsheet reads it. */
  protected onCellCopy(event: ClipboardEvent, row: LedgerRow, month: number): void {
    if (!event.clipboardData) {
      return;
    }
    event.preventDefault();
    const amount = row.amounts[month - 1];
    event.clipboardData.setData('text/plain', amount === null ? '' : String(amount));
    this.copied.set({ clientId: row.clientId, month });
  }

  /**
   * Ctrl+V on a cell pastes what was copied, here or in a spreadsheet. A block of cells copied from
   * a spreadsheet fills the cells from this one to the right and down, among the clients shown;
   * each cell is saved on its own. Cells that are not amounts are left out.
   */
  protected onCellPaste(event: ClipboardEvent, row: LedgerRow, month: number): void {
    const text = event.clipboardData?.getData('text/plain');
    if (!this.editable() || text === undefined) {
      return;
    }
    event.preventDefault();
    const visible = this.visibleRows();
    const first = visible.findIndex(({ clientId }) => clientId === row.clientId);
    let tooLarge = false;
    pastedCells(text).forEach((cells, rowOffset) => {
      const target = visible[first + rowOffset];
      cells.forEach((cell, monthOffset) => {
        const targetMonth = month + monthOffset;
        const amount = parsePastedAmount(cell);
        if (!target || targetMonth > MONTHS.length || amount === undefined) {
          return;
        }
        if (amount !== null && amount > MAX_CONTRIBUTION_AMOUNT) {
          tooLarge = true;
          return;
        }
        this.saveCell(target.clientId, targetMonth, amount);
      });
    });
    this.tooLarge.set(tooLarge);
  }

  /** Groups the thousands while typing, keeping the caret after the same digit. */
  protected onEditInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const raw = input.value;
    const caret = caretAfterClean(raw, input.selectionStart ?? raw.length, AMOUNT_FORMAT);
    const { text } = cleanNumber(raw, AMOUNT_FORMAT);
    input.value = text;
    input.setSelectionRange(caret, caret);
    this.editing.update((editing) => (editing ? { ...editing, text, selected: false } : editing));
  }

  protected onEditKeydown(event: KeyboardEvent, row: LedgerRow, month: number): void {
    switch (event.key) {
      case 'Enter':
        event.preventDefault();
        this.commit();
        return this.moveTo(row, month, event.shiftKey ? -1 : 1, 0);
      case 'Tab':
        event.preventDefault();
        this.commit();
        return this.moveTo(row, month, 0, event.shiftKey ? -1 : 1);
      case 'ArrowUp':
      case 'ArrowDown':
        event.preventDefault();
        this.commit();
        return this.moveTo(row, month, event.key === 'ArrowUp' ? -1 : 1, 0);
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this.editing.set(null);
        return this.focusCell(row.clientId, month);
    }
  }

  /** Saves what was typed in the cell, if it changed. An empty cell or 0 means no contribution. */
  protected commit(): void {
    const editing = this.editing();
    if (!editing) {
      return;
    }
    this.editing.set(null);
    const value = cleanNumber(editing.text, AMOUNT_FORMAT).value;
    if (value !== null && value > MAX_CONTRIBUTION_AMOUNT) {
      this.tooLarge.set(true);
      return;
    }
    this.saveCell(editing.clientId, editing.month, value === 0 ? null : value);
  }

  /**
   * Starts typing in a cell: with what it has, or replacing it with the key that was pressed.
   */
  private startEditing(row: LedgerRow, month: number, typed?: string): void {
    if (!this.editable()) {
      return;
    }
    const text = typed ?? formatNumber(row.amounts[month - 1], AMOUNT_FORMAT);
    this.tooLarge.set(false);
    this.copied.set(null);
    this.active.set({ clientId: row.clientId, month });
    this.editing.set({ clientId: row.clientId, month, text, selected: typed === undefined });
    afterNextRender(
      () => {
        const input = this.grid()?.nativeElement.querySelector<HTMLInputElement>('[data-edit]');
        if (!input) {
          return;
        }
        input.focus();
        if (this.editing()?.selected) {
          input.select();
        } else {
          input.setSelectionRange(input.value.length, input.value.length);
        }
      },
      { injector: this.injector },
    );
  }

  private saveCell(clientId: string, month: number, amount: number | null): void {
    const before = this.sheet.rows().find((row) => row.clientId === clientId)?.amounts[month - 1];
    if ((before ?? null) !== amount) {
      this.edited.emit();
      this.sheet.save(clientId, month, amount);
    }
  }

  private moveBy(
    event: KeyboardEvent,
    row: LedgerRow,
    month: number,
    rows: number,
    months: number,
  ): void {
    const target = this.targetOf(row, month, rows, months);
    // Tab at the edge of the sheet leaves it, as anywhere else on the page.
    if (event.key === 'Tab' && !target) {
      return;
    }
    event.preventDefault();
    if (target) {
      this.select(target);
    }
  }

  private moveTo(row: LedgerRow, month: number, rows: number, months: number): void {
    this.select(this.targetOf(row, month, rows, months) ?? { clientId: row.clientId, month });
  }

  /** The cell some rows and months away, among the clients shown; null past the edges. */
  private targetOf(row: LedgerRow, month: number, rows: number, months: number): Cell | null {
    const visible = this.visibleRows();
    const index = visible.findIndex(({ clientId }) => clientId === row.clientId) + rows;
    const targetMonth = month + months;
    if (index < 0 || index >= visible.length || targetMonth < 1 || targetMonth > MONTHS.length) {
      return null;
    }
    return { clientId: visible[index].clientId, month: targetMonth };
  }

  private select(cell: Cell): void {
    this.active.set(cell);
    this.focusCell(cell.clientId, cell.month);
  }

  private focusCell(clientId: string, month: number): void {
    afterNextRender(
      () => {
        const cell = this.grid()?.nativeElement.querySelector<HTMLElement>(
          `[data-cell="${CSS.escape(`${clientId}|${month}`)}"]`,
        );
        cell?.focus();
        cell?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      },
      { injector: this.injector },
    );
  }
}
