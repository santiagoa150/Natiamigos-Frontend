import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Natillera } from '../../../../natillera/domain/natillera';
import { CellState, ContributionSheet } from '../../../app/contribution-sheet';
import { LedgerRow } from '../../../domain/consolidated';
import { ConsolidatedGrid } from './consolidated-grid.organism';

const natillera: Natillera = {
  id: 'n1',
  year: 2020,
  status: 'ACTIVE',
  managementFee: 0,
  minimumMonthlyContribution: 50000,
  penaltyFreeDays: 5,
  latePenaltyPerWeek: 1000,
  loanInterestPercentage: 2,
  clientLimit: 10,
  clientIds: ['a', 'b'],
};

const row = (number: number, clientId: string, name: string, amounts: (number | null)[]) => ({
  number,
  clientId,
  name,
  phone: null,
  amounts: [...amounts, ...Array<null>(11 - amounts.length).fill(null)],
});

/** The sheet the page provides, recording what is saved. */
class FakeSheet {
  readonly rows = signal<LedgerRow[]>([
    row(1, 'a', 'Ana Pérez', [50000, 40000]),
    row(2, 'b', 'Beto Gómez', [60000]),
  ]);
  readonly saved: [string, number, number | null][] = [];
  readonly states = new Map<string, CellState>();

  cellState(clientId: string, month: number): CellState | null {
    return this.states.get(`${clientId}|${month}`) ?? null;
  }

  save(clientId: string, month: number, amount: number | null): void {
    this.saved.push([clientId, month, amount]);
  }
}

/** A clipboard event with the data jsdom does not build on its own. */
function clipboardEvent(type: 'copy' | 'paste', data: Partial<DataTransfer>): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', { value: data });
  return event;
}

describe('ConsolidatedGrid', () => {
  let sheet: FakeSheet;
  let fixture: ComponentFixture<ConsolidatedGrid>;
  let element: HTMLElement;
  let edited: number;

  const text = () => element.textContent?.replace(/\s+/g, ' ') ?? '';
  const cell = (clientId: string, month: number) =>
    element.querySelector<HTMLButtonElement>(`[data-cell="${clientId}|${month}"]`)!;
  const editor = () => element.querySelector<HTMLInputElement>('[data-edit]');
  const stable = () => fixture.whenStable();

  function press(target: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
  }

  async function click(target: HTMLElement): Promise<void> {
    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    target.click();
    await stable();
  }

  async function type(input: HTMLInputElement, value: string): Promise<void> {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await stable();
  }

  const isTabStop = (clientId: string, month: number) => cell(clientId, month).tabIndex === 0;

  beforeEach(async () => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
    sheet = new FakeSheet();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ContributionSheet, useValue: sheet }],
    });
    fixture = TestBed.createComponent(ConsolidatedGrid);
    fixture.componentRef.setInput('natillera', natillera);
    edited = 0;
    fixture.componentInstance.edited.subscribe(() => edited++);
    await stable();
    element = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('layout', () => {
    it('lists every client with its amounts, its total and the totals of each month', () => {
      expect(text()).toContain('Ana Pérez');
      expect(text()).toContain('Beto Gómez');
      expect(text()).toContain('$ 90.000');
      expect(text()).toContain('$ 110.000');
      expect(text()).toContain('$ 150.000');
    });

    it('labels each cell for screen readers', () => {
      expect(cell('a', 1).getAttribute('aria-label')).toBe('Ana Pérez, Enero: 50.000 pesos');
      expect(cell('a', 3).getAttribute('aria-label')).toBe('Ana Pérez, Marzo: sin abono');
    });

    it('marks the amounts under the monthly minimum', () => {
      expect(cell('a', 2).title).toBe('Por debajo del mínimo mensual ($ 50.000)');
      expect(cell('a', 1).title).toBe('');
    });

    it('marks the cells being saved and those that failed', async () => {
      sheet.states.set('a|1', 'saving');
      sheet.states.set('b|1', 'failed');
      sheet.rows.set([...sheet.rows()]);
      await stable();

      expect(cell('a', 1).className).toContain('opacity-60');
      expect(cell('b', 1).parentElement!.querySelector('.border-t-danger-500')).not.toBeNull();
    });

    it('shows the keys that can be used', () => {
      expect(text()).toContain('escribe el abono');
    });
  });

  describe('search', () => {
    it('shows only the clients whose name matches, while the totals count everyone', async () => {
      fixture.componentRef.setInput('search', 'gomez');
      await stable();

      expect(text()).not.toContain('Ana Pérez');
      expect(text()).toContain('Beto Gómez');
      expect(text()).toContain('Se muestran 1 de 2 clientes.');
      expect(text()).toContain('$ 150.000');
    });

    it('says when no client matches', async () => {
      fixture.componentRef.setInput('search', '  zz  ');
      await stable();

      expect(text()).toContain('Ningún cliente coincide con «zz»');
    });
  });

  describe('selecting', () => {
    it('reaches the first cell with Tab until another is selected', async () => {
      expect(isTabStop('a', 1)).toBe(true);

      await click(cell('b', 3));

      expect(isTabStop('a', 1)).toBe(false);
      expect(isTabStop('b', 3)).toBe(true);
    });

    it('selects the cell that gets the focus', async () => {
      cell('b', 2).dispatchEvent(new FocusEvent('focus'));
      await stable();

      expect(isTabStop('b', 2)).toBe(true);
    });

    it('moves with the arrows, Tab, Home and End', async () => {
      await click(cell('a', 1));

      press(cell('a', 1), 'ArrowRight');
      await stable();
      expect(isTabStop('a', 2)).toBe(true);

      press(cell('a', 2), 'ArrowDown');
      await stable();
      expect(isTabStop('b', 2)).toBe(true);

      press(cell('b', 2), 'ArrowLeft');
      await stable();
      expect(isTabStop('b', 1)).toBe(true);

      press(cell('b', 1), 'ArrowUp');
      await stable();
      expect(isTabStop('a', 1)).toBe(true);

      press(cell('a', 1), 'End');
      await stable();
      expect(isTabStop('a', 11)).toBe(true);

      press(cell('a', 11), 'Home');
      await stable();
      expect(isTabStop('a', 1)).toBe(true);

      press(cell('a', 1), 'Tab');
      await stable();
      expect(isTabStop('a', 2)).toBe(true);

      press(cell('a', 2), 'Tab', { shiftKey: true });
      await stable();
      expect(isTabStop('a', 1)).toBe(true);
    });

    it('stays put at the edges, but lets Tab leave the sheet', async () => {
      await click(cell('a', 1));

      const up = press(cell('a', 1), 'ArrowUp');
      const back = press(cell('a', 1), 'Tab', { shiftKey: true });
      await stable();

      expect(up.defaultPrevented).toBe(true);
      expect(back.defaultPrevented).toBe(false);
      expect(isTabStop('a', 1)).toBe(true);
    });

    it('leaves the keys with Ctrl to the browser', () => {
      const event = press(cell('a', 1), 'ArrowRight', { ctrlKey: true });

      expect(event.defaultPrevented).toBe(false);
    });

    it('selects nothing again when another natillera is shown', async () => {
      await click(cell('b', 3));

      fixture.componentRef.setInput('natillera', { ...natillera, id: 'n2' });
      await stable();

      expect(isTabStop('a', 1)).toBe(true);
    });
  });

  describe('typing', () => {
    it('starts typing with a second click, keeping the amount selected', async () => {
      await click(cell('a', 1));
      await click(cell('a', 1));

      expect(editor()?.value).toBe('50.000');
    });

    it('starts typing with Enter or F2', async () => {
      press(cell('a', 2), 'F2');
      await stable();

      expect(editor()?.value).toBe('40.000');
    });

    it('replaces the amount with the digit typed and saves it with Enter, moving down', async () => {
      press(cell('a', 1), '7');
      await stable();
      expect(editor()?.value).toBe('7');

      await type(editor()!, '70000');
      press(editor()!, 'Enter');
      await stable();

      expect(sheet.saved).toEqual([['a', 1, 70000]]);
      expect(edited).toBe(1);
      expect(editor()).toBeNull();
      expect(isTabStop('b', 1)).toBe(true);
    });

    it('keeps the digits typed before the field shows up', async () => {
      press(cell('a', 3), '1');
      press(cell('a', 3), '2');
      await stable();

      expect(editor()?.value).toBe('12');
    });

    it('saves with Tab moving right, and with the arrows moving up or down', async () => {
      press(cell('a', 3), '5');
      await stable();
      press(editor()!, 'Tab');
      await stable();
      expect(isTabStop('a', 4)).toBe(true);

      press(cell('b', 3), '6');
      await stable();
      press(editor()!, 'ArrowUp');
      await stable();

      expect(sheet.saved).toEqual([
        ['a', 3, 5],
        ['b', 3, 6],
      ]);
      expect(isTabStop('a', 3)).toBe(true);
    });

    it('saves when leaving the field', async () => {
      press(cell('b', 2), '9');
      await stable();
      editor()!.dispatchEvent(new Event('blur'));
      await stable();

      expect(sheet.saved).toEqual([['b', 2, 9]]);
    });

    it('does not save an amount that did not change', async () => {
      press(cell('a', 1), 'Enter');
      await stable();
      press(editor()!, 'Enter');
      await stable();

      expect(sheet.saved).toEqual([]);
      expect(edited).toBe(0);
    });

    it('takes 0 or an empty cell as no contribution', async () => {
      press(cell('a', 1), '0');
      await stable();
      press(editor()!, 'Enter');
      await stable();

      expect(sheet.saved).toEqual([['a', 1, null]]);
    });

    it('cancels with Esc, without saving', async () => {
      press(cell('a', 1), '3');
      await stable();
      const event = press(editor()!, 'Escape');
      await stable();

      expect(event.defaultPrevented).toBe(true);
      expect(editor()).toBeNull();
      expect(sheet.saved).toEqual([]);
    });

    it('refuses an amount larger than the API accepts, until the alert is closed', async () => {
      press(cell('a', 1), '9');
      await stable();
      await type(editor()!, '9999999999');
      press(editor()!, 'Enter');
      await stable();

      expect(sheet.saved).toEqual([]);
      expect(text()).toContain('Ese valor es demasiado grande para un abono.');

      element.querySelector<HTMLButtonElement>('[aria-label="Cerrar aviso"]')!.click();
      await stable();
      expect(text()).not.toContain('demasiado grande');
    });

    it('clears a cell with Supr', async () => {
      press(cell('a', 2), 'Delete');
      press(cell('a', 3), 'Backspace');
      await stable();

      expect(sheet.saved).toEqual([['a', 2, null]]);
    });
  });

  describe('a finished natillera', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('natillera', { ...natillera, status: 'FINISHED' });
      await stable();
    });

    it('cannot be typed in or cleared', async () => {
      await click(cell('a', 1));
      await click(cell('a', 1));
      press(cell('a', 1), '5');
      press(cell('a', 1), 'Delete');
      await stable();

      expect(editor()).toBeNull();
      expect(sheet.saved).toEqual([]);
    });

    it('takes no pasted amounts and shows no keys to type', async () => {
      cell('a', 1).dispatchEvent(clipboardEvent('paste', { getData: () => '1000' }));
      await stable();

      expect(sheet.saved).toEqual([]);
      expect(text()).not.toContain('escribe el abono');
    });
  });

  describe('clipboard', () => {
    it('copies the amount of a cell as plain digits, and marks it until Esc', async () => {
      const setData = vi.fn();
      cell('a', 1).dispatchEvent(clipboardEvent('copy', { setData }));
      await stable();

      expect(setData).toHaveBeenCalledWith('text/plain', '50000');
      expect(cell('a', 1).className).toContain('outline-dashed');

      press(cell('a', 1), 'Escape');
      await stable();
      expect(cell('a', 1).className).not.toContain('outline-dashed');
    });

    it('copies an empty cell as nothing', () => {
      const setData = vi.fn();
      cell('a', 5).dispatchEvent(clipboardEvent('copy', { setData }));

      expect(setData).toHaveBeenCalledWith('text/plain', '');
    });

    it('pastes a block of cells to the right and down, leaving out what is not an amount', async () => {
      cell('a', 10).dispatchEvent(
        clipboardEvent('paste', { getData: () => '1.000\t2.000\tthree\nhola\t3000\n4000' }),
      );
      await stable();

      expect(sheet.saved).toEqual([
        ['a', 10, 1000],
        ['a', 11, 2000],
        ['b', 11, 3000],
      ]);
    });

    it('leaves out the pasted amounts that are too large, and says so', async () => {
      cell('a', 3).dispatchEvent(clipboardEvent('paste', { getData: () => '99999999999\t5' }));
      await stable();

      expect(sheet.saved).toEqual([['a', 4, 5]]);
      expect(text()).toContain('demasiado grande');
    });
  });
});
