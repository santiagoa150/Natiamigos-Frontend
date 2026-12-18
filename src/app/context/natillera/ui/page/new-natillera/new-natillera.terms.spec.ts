import { FormControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { AppError } from '../../../../../shared/domain/error/exception';
import {
  MAX_AMOUNT,
  TERM_GROUPS,
  createErrorMessage,
  fieldError,
  integer,
  maxTwoDecimals,
} from './new-natillera.terms';

/** A touched control with the given errors. */
function touched(errors: Record<string, unknown> | null, value: unknown = 1): FormControl {
  const control = new FormControl(value);
  control.setErrors(errors);
  control.markAsTouched();
  return control;
}

describe('new natillera terms', () => {
  it('groups every term, each with its digits and unit', () => {
    const fields = TERM_GROUPS.flatMap((group) => group.fields);

    expect(fields.map(({ key }) => key)).toEqual([
      'minimumMonthlyContribution',
      'penaltyFreeDays',
      'latePenaltyPerWeek',
      'loanInterestPercentage',
      'managementFee',
      'clientLimit',
    ]);
    expect(fields.map(({ maxDigits }) => maxDigits)).toEqual([
      String(MAX_AMOUNT).length,
      2,
      String(MAX_AMOUNT).length,
      3,
      String(MAX_AMOUNT).length,
      5,
    ]);
    expect(fields.map(({ suffix }) => suffix)).toEqual([null, 'días', null, '%', null, 'clientes']);
    expect(TERM_GROUPS.filter((group) => group.withClients)).toHaveLength(1);
  });

  describe('integer', () => {
    it('accepts whole numbers and empty values', () => {
      expect(integer(new FormControl(3))).toBeNull();
      expect(integer(new FormControl(null))).toBeNull();
      expect(integer(new FormControl(3.5))).toEqual({ integer: true });
    });
  });

  describe('maxTwoDecimals', () => {
    it('accepts up to two decimals and empty values', () => {
      expect(maxTwoDecimals(new FormControl(2.25))).toBeNull();
      expect(maxTwoDecimals(new FormControl(0.1 + 0.2))).toBeNull();
      expect(maxTwoDecimals(new FormControl(null))).toBeNull();
      expect(maxTwoDecimals(new FormControl(2.255))).toEqual({ decimals: true });
    });
  });

  describe('fieldError', () => {
    it('says nothing until the field is touched or while it is valid', () => {
      const untouched = new FormControl(null);
      untouched.setErrors({ required: true });

      expect(fieldError('year', untouched)).toBeNull();
      expect(fieldError('year', touched(null))).toBeNull();
    });

    it.each([
      ['year', { required: true }, 'Escribe el año de la natillera.'],
      ['managementFee', { required: true }, 'Escribe un valor.'],
      ['year', { taken: true }, 'Ya existe la natillera de 2026.'],
      ['year', { min: true }, 'Escribe un año entre 2000 y 2100.'],
      ['clientLimit', { min: true }, 'Escribe un número entero de clientes entre 1 y 10000.'],
      ['penaltyFreeDays', { max: true }, 'Escribe un número entero de días entre 0 y 31.'],
      ['minimumMonthlyContribution', { min: true }, 'El valor no puede ser negativo.'],
      ['latePenaltyPerWeek', { integer: true }, 'Escribe un valor en pesos, sin centavos.'],
      ['loanInterestPercentage', { decimals: true }, 'Usa máximo 2 decimales.'],
      ['loanInterestPercentage', { max: true }, 'Escribe un porcentaje entre 0 y 100.'],
    ] as const)('explains %s with %o', (key, errors, message) => {
      expect(fieldError(key, touched(errors, 2026))).toBe(message);
    });
  });

  describe('createErrorMessage', () => {
    const error = (statusCode: number) => ({ statusCode }) as AppError;

    it.each([
      [409, 'Ya existe una natillera para ese año'],
      [403, 'Tu rol no tiene permiso para crear natilleras.'],
      [400, 'Algunos datos no son válidos.'],
      [0, 'No pudimos conectarnos con el servidor.'],
      [408, 'No pudimos conectarnos con el servidor.'],
      [500, 'Algo salió mal de nuestro lado.'],
    ])('explains a %i', (statusCode, message) => {
      expect(createErrorMessage(error(statusCode))).toContain(message);
    });
  });
});
