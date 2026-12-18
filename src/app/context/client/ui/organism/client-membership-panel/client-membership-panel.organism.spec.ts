import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { Natillera } from '../../../../natillera/domain/natillera';
import {
  CLIENT_HAS_CONTRIBUTIONS,
  ClientMembershipPanel,
  MembershipFailure,
} from './client-membership-panel.organism';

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

async function render(failure: MembershipFailure | null, canSeeConsolidated = false) {
  const fixture = TestBed.createComponent(ClientMembershipPanel);
  fixture.componentRef.setInput('natillera', natillera);
  fixture.componentRef.setInput('memberCount', 4);
  fixture.componentRef.setInput('failure', failure);
  fixture.componentRef.setInput('canSeeConsolidated', canSeeConsolidated);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  return { fixture, element, text: () => element.textContent?.replace(/\s+/g, ' ') ?? '' };
}

const failure = (statusCode: number, adding = true, code?: string): MembershipFailure => ({
  name: 'Ana',
  adding,
  statusCode,
  code,
});

describe('ClientMembershipPanel', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('says how many clients the natillera has out of its limit', async () => {
    const { element, text } = await render(null);

    expect(text()).toContain('Elige los clientes de la natillera 2026');
    expect(text()).toContain('4 de 10 clientes');
    expect(element.querySelector<HTMLElement>('.bg-primary-500')!.style.width).toBe('40%');
    expect(element.querySelector('[role=alert]')).toBeNull();
  });

  it('ends choosing with Listo', async () => {
    const { fixture, element } = await render(null);
    let done = false;
    fixture.componentInstance.done.subscribe(() => (done = true));

    element.querySelector<HTMLButtonElement>('.btn-primary')!.click();

    expect(done).toBe(true);
  });

  it.each([
    [failure(409, true), 'No pudimos agregar a Ana: la natillera ya no tiene cupo'],
    [failure(409, false), 'No pudimos quitar a Ana: la natillera necesita al menos un cliente'],
    [failure(404), 'No pudimos agregar a Ana: ya no existe.'],
    [failure(403), 'Tu rol no tiene permiso para cambiar los clientes de la natillera.'],
    [failure(0), 'No pudimos guardar el cambio de Ana. Revisa tu conexión'],
    [failure(408), 'No pudimos guardar el cambio de Ana. Revisa tu conexión'],
    [failure(500), 'No pudimos guardar el cambio de Ana. Inténtalo de nuevo en unos minutos.'],
  ])('explains why a change could not be saved (%#)', async (given, message) => {
    const { text } = await render(given);

    expect(text()).toContain(message);
    expect(text()).not.toContain('Ir al consolidado');
  });

  it('sends to the consolidated a client that cannot leave because of its contributions', async () => {
    const { text } = await render(failure(409, false, CLIENT_HAS_CONTRIBUTIONS), true);

    expect(text()).toContain(
      'No pudimos quitar a Ana de la natillera 2026 porque ya tiene abonos registrados en ella.',
    );
    expect(text()).toContain('Ir al consolidado');
  });

  it('does not offer the consolidated to who cannot see it', async () => {
    const { text } = await render(failure(409, false, CLIENT_HAS_CONTRIBUTIONS), false);

    expect(text()).not.toContain('Ir al consolidado');
  });

  it('dismisses the failure', async () => {
    const { fixture, element } = await render(failure(500));
    let dismissed = false;
    fixture.componentInstance.dismissed.subscribe(() => (dismissed = true));

    element.querySelector<HTMLButtonElement>('[aria-label="Cerrar aviso"]')!.click();

    expect(dismissed).toBe(true);
  });
});
