import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Natillera } from '../../../../natillera/domain/natillera';
import { ClientListAction, ClientListActions } from './client-list-actions.organism';

const natillera: Natillera = {
  id: 'n1',
  year: 2026,
  status: 'ACTIVE',
  managementFee: 0,
  minimumMonthlyContribution: 50000,
  penaltyFreeDays: 5,
  latePenaltyPerWeek: 1000,
  loanInterestPercentage: 2,
  clientLimit: 10,
  clientIds: ['a', 'b'],
};

async function render(
  inputs: { canManage?: boolean; busy?: ClientListAction; failed?: ClientListAction } = {},
) {
  const fixture = TestBed.createComponent(ClientListActions);
  fixture.componentRef.setInput('natillera', natillera);
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const button = (label: string) =>
    [...element.querySelectorAll('button')].find((each) => each.textContent?.includes(label));
  return {
    fixture,
    button,
    text: () => element.textContent?.replace(/\s+/g, ' ') ?? '',
  };
}

describe('ClientListActions', () => {
  it('says how many clients the natillera has out of its limit', async () => {
    const { text } = await render();

    expect(text()).toContain('La natillera 2026 tiene 2 de 10 clientes posibles.');
  });

  it('offers to choose the clients only when they can be chosen', async () => {
    expect((await render()).button('Elegir clientes')).toBeUndefined();
    expect((await render({ canManage: true })).button('Elegir clientes')).toBeDefined();
  });

  it('emits each action clicked', async () => {
    const { fixture, button } = await render({ canManage: true });
    const emitted: string[] = [];
    fixture.componentInstance.manage.subscribe(() => emitted.push('manage'));
    fixture.componentInstance.print.subscribe(() => emitted.push('print'));
    fixture.componentInstance.download.subscribe(() => emitted.push('download'));

    button('Elegir clientes')!.click();
    button('Imprimir')!.click();
    button('Descargar listado')!.click();

    expect(emitted).toEqual(['manage', 'print', 'download']);
  });

  it('waits while an action is being done, showing which', async () => {
    const printing = await render({ busy: 'print' });
    expect(printing.button('Preparando…')!.disabled).toBe(true);
    expect(printing.button('Descargar listado')!.disabled).toBe(true);

    const downloading = await render({ busy: 'download' });
    expect(downloading.button('Generando Excel…')!.disabled).toBe(true);
    expect(downloading.button('Imprimir')!.disabled).toBe(true);
  });

  it('says which action failed', async () => {
    expect((await render({ failed: 'print' })).text()).toContain(
      'No pudimos preparar la impresión.',
    );
    expect((await render({ failed: 'download' })).text()).toContain(
      'No pudimos generar el listado.',
    );
  });
});
