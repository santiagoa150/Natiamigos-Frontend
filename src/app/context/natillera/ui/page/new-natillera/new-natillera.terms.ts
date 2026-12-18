import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { AppError } from '../../../../../shared/domain/error/exception';
import { NatilleraDraft } from '../../../domain/natillera';
import {
  TermField,
  TermKey,
  TermKind,
} from '../../organism/natillera-term-field/natillera-term-field.organism';

export const MIN_YEAR = 2000;
export const MAX_YEAR = 2100;
export const MAX_AMOUNT = 2_147_483_647;
export const MAX_DAYS = 31;
export const MAX_CLIENTS = 10_000;

/** A group of terms of the form, in its own card. */
export interface TermGroup {
  readonly title: string;
  readonly fields: readonly TermField[];
  /** Whether the group also chooses the clients of the natillera. */
  readonly withClients?: boolean;
}

/** Digits allowed before the decimal separator, by kind of term. */
const MAX_DIGITS: Readonly<Record<TermKind, number>> = {
  money: String(MAX_AMOUNT).length,
  days: String(MAX_DAYS).length,
  percentage: 3,
  count: String(MAX_CLIENTS).length,
};

const SUFFIXES: Readonly<Record<TermKind, string | null>> = {
  money: null,
  days: $localize`:@@natillera.new.field.daysUnit:días`,
  percentage: '%',
  count: $localize`:@@natillera.new.field.clientsUnit:clientes`,
};

const term = (key: TermKey, kind: TermKind, label: string, hint: string): TermField => ({
  key,
  kind,
  label,
  hint,
  maxDigits: MAX_DIGITS[kind],
  suffix: SUFFIXES[kind],
});

/** The terms of a natillera, grouped as the form shows them. */
export const TERM_GROUPS: readonly TermGroup[] = [
  {
    title: $localize`:@@natillera.new.group.contributions:Aportes y multas`,
    fields: [
      term(
        'minimumMonthlyContribution',
        'money',
        $localize`:@@natillera.new.field.contribution:Cuota mínima mensual`,
        $localize`:@@natillera.new.field.contributionHint:Lo mínimo que cada socio aporta cada mes.`,
      ),
      term(
        'penaltyFreeDays',
        'days',
        $localize`:@@natillera.new.field.penaltyFreeDays:Días sin multa`,
        $localize`:@@natillera.new.field.penaltyFreeDaysHint:Plazo para pagar la cuota del mes sin multa.`,
      ),
      term(
        'latePenaltyPerWeek',
        'money',
        $localize`:@@natillera.new.field.latePenalty:Multa por semana de atraso`,
        $localize`:@@natillera.new.field.latePenaltyHint:Se cobra por cada semana que la cuota se paga tarde, pasados los días sin multa.`,
      ),
    ],
  },
  {
    title: $localize`:@@natillera.new.group.loans:Préstamos`,
    fields: [
      term(
        'loanInterestPercentage',
        'percentage',
        $localize`:@@natillera.new.field.loanInterest:Interés mensual de préstamos`,
        $localize`:@@natillera.new.field.loanInterestHint:Lo que pagan cada mes los préstamos que hace la natillera a sus socios.`,
      ),
    ],
  },
  {
    title: $localize`:@@natillera.new.group.administration:Administración`,
    fields: [
      term(
        'managementFee',
        'money',
        $localize`:@@natillera.new.field.commission:Comisión por manejo`,
        $localize`:@@natillera.new.field.commissionHint:Valor fijo que cobra la administración por manejar la natillera.`,
      ),
    ],
  },
  {
    title: $localize`:@@natillera.new.group.clients:Clientes`,
    withClients: true,
    fields: [
      term(
        'clientLimit',
        'count',
        $localize`:@@natillera.new.field.clientLimit:Límite de clientes`,
        $localize`:@@natillera.new.field.clientLimitHint:Lo máximo de clientes que pueden participar en la natillera.`,
      ),
    ],
  },
];

export const integer: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  control.value === null || Number.isInteger(control.value) ? null : { integer: true };

export const maxTwoDecimals: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value as number | null;
  return value === null || Math.abs(value * 100 - Math.round(value * 100)) < 1e-9
    ? null
    : { decimals: true };
};

/**
 * Why the value of a field is not valid, once it was touched; null if it is valid or untouched.
 */
export function fieldError(
  key: Exclude<keyof NatilleraDraft, 'clientIds'>,
  control: AbstractControl,
): string | null {
  if (!control.touched || !control.errors) {
    return null;
  }
  const errors = control.errors;
  if (errors['required']) {
    return key === 'year'
      ? $localize`:@@natillera.new.error.yearRequired:Escribe el año de la natillera.`
      : $localize`:@@natillera.new.error.required:Escribe un valor.`;
  }
  if (key === 'year') {
    return errors['taken']
      ? $localize`:@@natillera.new.error.yearTaken:Ya existe la natillera de ${control.value}:YEAR:.`
      : $localize`:@@natillera.new.error.yearRange:Escribe un año entre ${MIN_YEAR}:MIN: y ${MAX_YEAR}:MAX:.`;
  }
  if (key === 'clientLimit') {
    return $localize`:@@natillera.new.error.clientLimit:Escribe un número entero de clientes entre 1 y ${MAX_CLIENTS}:MAX:.`;
  }
  if (key === 'penaltyFreeDays') {
    return $localize`:@@natillera.new.error.days:Escribe un número entero de días entre 0 y ${MAX_DAYS}:MAX:.`;
  }
  if (
    key === 'minimumMonthlyContribution' ||
    key === 'latePenaltyPerWeek' ||
    key === 'managementFee'
  ) {
    return errors['min']
      ? $localize`:@@natillera.new.error.negative:El valor no puede ser negativo.`
      : $localize`:@@natillera.new.error.money:Escribe un valor en pesos, sin centavos.`;
  }
  return errors['decimals']
    ? $localize`:@@natillera.new.error.decimals:Usa máximo 2 decimales.`
    : $localize`:@@natillera.new.error.percentage:Escribe un porcentaje entre 0 y 100.`;
}

/**
 * Translates an API error into a message the user can act on.
 */
export function createErrorMessage(error: AppError): string {
  switch (error.statusCode) {
    case 409:
      return $localize`:@@natillera.new.error.conflict:Ya existe una natillera para ese año o ya hay una natillera activa. Recarga la página para ver la información actualizada.`;
    case 403:
      return $localize`:@@natillera.new.error.forbidden:Tu rol no tiene permiso para crear natilleras.`;
    case 400:
      return $localize`:@@natillera.new.error.invalid:Algunos datos no son válidos. Revísalos e inténtalo de nuevo.`;
    case 0:
    case 408:
      return $localize`:@@natillera.new.error.network:No pudimos conectarnos con el servidor. Revisa tu conexión a internet.`;
    default:
      return $localize`:@@natillera.new.error.unknown:Algo salió mal de nuestro lado. Inténtalo de nuevo en unos minutos.`;
  }
}
