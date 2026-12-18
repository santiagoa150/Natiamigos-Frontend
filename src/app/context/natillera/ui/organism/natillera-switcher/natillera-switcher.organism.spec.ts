import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { aNatillera, button, query, textOf } from '../../../../../../testing/fakes';
import { NatilleraLoadStatus } from '../../../app/natillera.store';
import { Natillera } from '../../../domain/natillera';
import { NatilleraSwitcher } from './natillera-switcher.organism';

const natilleras = [
  aNatillera({ id: 'n26', year: 2026 }),
  aNatillera({ id: 'n25', year: 2025, status: 'FINISHED' }),
];

async function render(
  status: NatilleraLoadStatus,
  selected: Natillera | null = natilleras[0],
  list = natilleras,
) {
  const fixture = TestBed.createComponent(NatilleraSwitcher);
  fixture.componentRef.setInput('natilleras', list);
  fixture.componentRef.setInput('selected', selected);
  fixture.componentRef.setInput('status', status);
  await fixture.whenStable();
  const years: number[] = [];
  let retried = 0;
  fixture.componentInstance.selectYear.subscribe((year) => years.push(year));
  fixture.componentInstance.retry.subscribe(() => retried++);
  return { fixture, years, retried: () => retried };
}

describe('NatilleraSwitcher', () => {
  it('shows a placeholder while the natilleras load', async () => {
    const { fixture } = await render('loading');

    expect(textOf(fixture)).toContain('Cargando natillera…');
  });

  it('offers to try again when the natilleras could not be loaded', async () => {
    const { fixture, retried } = await render('error');

    button(fixture, 'Natillera no disponible').click();

    expect(retried()).toBe(1);
  });

  it('shows nothing without natilleras', async () => {
    const { fixture } = await render('ready', null, []);

    expect(textOf(fixture)).toBe('');
  });

  it('names the natillera the user is looking at, and switches to another year', async () => {
    const { fixture, years } = await render('ready');
    const toggle = query<HTMLButtonElement>(fixture, 'button[aria-haspopup]');
    expect(textOf(fixture)).toContain('2026');

    toggle.click();
    await fixture.whenStable();

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(textOf(fixture)).toContain('Activa');
    expect(textOf(fixture)).toContain('Finalizada');
    const items = (fixture.nativeElement as HTMLElement).querySelectorAll('[role=menuitemradio]');
    expect(items[0].getAttribute('aria-checked')).toBe('true');

    (items[1] as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(years).toEqual([2025]);
    expect((fixture.nativeElement as HTMLElement).querySelector('[role=menu]')).toBeNull();
  });

  it('names no natillera when none is chosen nor active', async () => {
    const { fixture } = await render('ready', null);

    expect(textOf(fixture)).toContain('Natilleras');
  });

  it('shows a finished natillera chosen', async () => {
    const { fixture } = await render('ready', natilleras[1]);

    expect(textOf(fixture)).toContain('2025');
  });

  it('closes with Escape or a click outside, but not with a click inside', async () => {
    const { fixture } = await render('ready');
    const menu = () => (fixture.nativeElement as HTMLElement).querySelector('[role=menu]');
    const toggle = query<HTMLButtonElement>(fixture, 'button[aria-haspopup]');

    toggle.click();
    await fixture.whenStable();
    menu()!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await fixture.whenStable();
    expect(menu()).not.toBeNull();

    document.body.click();
    await fixture.whenStable();
    expect(menu()).toBeNull();

    toggle.click();
    await fixture.whenStable();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(menu()).toBeNull();
  });
});
