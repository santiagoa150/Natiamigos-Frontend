import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { Natillera } from '../../../domain/natillera';
import { NatilleraTermField, TermField, TermKind } from './natillera-term-field.organism';

const previous: Natillera = {
  id: 'n1',
  year: 2025,
  status: 'FINISHED',
  managementFee: 20000,
  minimumMonthlyContribution: 50000,
  penaltyFreeDays: 5,
  latePenaltyPerWeek: 1000,
  loanInterestPercentage: 2.5,
  clientLimit: 10,
  clientIds: ['a'],
};

const fields: Record<TermKind, TermField> = {
  money: {
    key: 'minimumMonthlyContribution',
    kind: 'money',
    label: 'Cuota',
    hint: 'Lo mínimo',
    maxDigits: 10,
    suffix: null,
  },
  days: {
    key: 'penaltyFreeDays',
    kind: 'days',
    label: 'Días',
    hint: 'Plazo',
    maxDigits: 2,
    suffix: 'días',
  },
  percentage: {
    key: 'loanInterestPercentage',
    kind: 'percentage',
    label: 'Interés',
    hint: 'Mensual',
    maxDigits: 3,
    suffix: '%',
  },
  count: {
    key: 'clientLimit',
    kind: 'count',
    label: 'Límite',
    hint: 'Máximo',
    maxDigits: 5,
    suffix: 'clientes',
  },
};

async function render(
  field: TermField,
  value: number | null,
  inputs: { previous?: Natillera | null; error?: string | null } = {},
) {
  const control = new FormControl<number | null>(value);
  const fixture = TestBed.createComponent(NatilleraTermField);
  fixture.componentRef.setInput('field', field);
  fixture.componentRef.setInput('control', control);
  for (const [name, input] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, input);
  }
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  return { fixture, control, element, text: () => element.textContent?.replace(/\s+/g, ' ') ?? '' };
}

describe('NatilleraTermField', () => {
  it('shows the field with its label, hint and error', async () => {
    const { element, text } = await render(fields.days, 5, { error: 'Escribe un valor.' });

    const input = element.querySelector<HTMLInputElement>('input')!;
    expect(element.querySelector('label')!.getAttribute('for')).toBe('penaltyFreeDays');
    expect(input.id).toBe('penaltyFreeDays');
    expect(input.getAttribute('aria-describedby')).toBe(
      'penaltyFreeDays-hint penaltyFreeDays-error',
    );
    expect(text()).toContain('Días');
    expect(text()).toContain('Plazo');
    expect(element.querySelector('#penaltyFreeDays-error')!.textContent?.trim()).toBe(
      'Escribe un valor.',
    );
  });

  it('writes what the user types in the control', async () => {
    const { fixture, control, element } = await render(fields.count, null);
    const input = element.querySelector<HTMLInputElement>('input')!;

    input.value = '12';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(control.value).toBe(12);
  });

  it('marks nothing without a natillera copied, or when the copied term is kept', async () => {
    expect((await render(fields.money, 1000)).text()).not.toContain('Cambiado');
    expect((await render(fields.money, 50000, { previous })).text()).not.toContain('Cambiado');
  });

  it.each([
    ['money', 60000, '$ 50.000'],
    ['days', 3, 'En 2025: 5'],
    ['percentage', 3, '2,5 %'],
    ['count', 20, 'En 2025: 10'],
  ] as const)(
    'marks a changed %s term with the value it had before',
    async (kind, value, before) => {
      const { text } = await render(fields[kind], value, { previous });

      expect(text()).toContain('Cambiado');
      expect(text()).toContain('En 2025:');
      expect(text()).toContain(before);
    },
  );

  it('uses the value it had before again', async () => {
    const { fixture, control, element, text } = await render(fields.money, 60000, { previous });

    [...element.querySelectorAll('button')]
      .find((button) => button.textContent?.includes('Usar ese valor'))!
      .click();
    await fixture.whenStable();

    expect(control.value).toBe(50000);
    expect(text()).not.toContain('Cambiado');
  });
});
