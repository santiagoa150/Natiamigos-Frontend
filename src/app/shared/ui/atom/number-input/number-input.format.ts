/**
 * How a NumberInput reads and shows its value (Colombian convention: "1.500.000" and "2,5").
 */
export interface NumberFormat {
  /** Maximum decimals; 0 only accepts whole numbers. */
  readonly decimals: number;
  /** Whether to group thousands with "." (e.g. amounts of money). */
  readonly grouping: boolean;
  /** Maximum digits before the decimal separator. */
  readonly maxIntegerDigits: number;
}

export const DECIMAL_SEPARATOR = ',';
export const GROUP_SEPARATOR = '.';

export interface CleanNumber {
  /** The text to show. */
  readonly text: string;
  /** The number it represents, or null when empty. */
  readonly value: number | null;
}

/**
 * Cleans what the user typed or pasted: keeps the digits and, when decimals are allowed, one decimal
 * separator ("," or, if thousands are not grouped, also "."); drops leading zeros, extra digits and
 * anything else, such as letters, signs or currency symbols.
 */
export function cleanNumber(raw: string, format: NumberFormat): CleanNumber {
  const acceptsDot = !format.grouping;
  let integer = '';
  let fraction = '';
  let hasSeparator = false;

  for (const char of raw) {
    if (char >= '0' && char <= '9') {
      if (hasSeparator) {
        fraction += char;
      } else {
        integer += char;
      }
    } else if (
      format.decimals > 0 &&
      !hasSeparator &&
      (char === DECIMAL_SEPARATOR || (acceptsDot && char === '.'))
    ) {
      hasSeparator = true;
    }
  }

  integer = integer.replace(/^0+(?=\d)/, '').slice(0, format.maxIntegerDigits);
  fraction = fraction.slice(0, format.decimals);
  if (hasSeparator && integer === '') {
    integer = '0';
  }

  const grouped = format.grouping
    ? integer.replace(/\B(?=(\d{3})+(?!\d))/g, GROUP_SEPARATOR)
    : integer;
  return {
    text: hasSeparator ? `${grouped}${DECIMAL_SEPARATOR}${fraction}` : grouped,
    value: integer === '' ? null : Number(fraction ? `${integer}.${fraction}` : integer),
  };
}

/**
 * Formats a number as the input shows it, e.g. 1500000 → "1.500.000" and 2.5 → "2,5".
 */
export function formatNumber(value: number | null | undefined, format: NumberFormat): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '';
  }
  const rounded = Number(value.toFixed(format.decimals));
  return cleanNumber(String(rounded).replace('.', DECIMAL_SEPARATOR), format).text;
}

/**
 * Finds where the caret goes in the cleaned text so it stays after the same character the user was
 * typing at, even when separators are added or removed.
 * @param raw - The text before cleaning.
 * @param caret - The caret position in `raw`.
 * @param format - How the number is read.
 */
export function caretAfterClean(raw: string, caret: number, format: NumberFormat): number {
  const before = cleanNumber(raw.slice(0, caret), format).text;
  const significant = before.replaceAll(GROUP_SEPARATOR, '').length;
  const text = cleanNumber(raw, format).text;

  let seen = 0;
  for (let index = 0; index < text.length; index++) {
    if (seen === significant) {
      return index;
    }
    if (!format.grouping || text[index] !== GROUP_SEPARATOR) {
      seen++;
    }
  }
  return text.length;
}
