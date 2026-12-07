/**
 * CLIENTS_MODULE is the module that manages the clients.
 */
export const CLIENTS_MODULE = 'CLIENTS';

/** The largest page of clients the API returns. */
export const MAX_CLIENT_PAGE_SIZE = 100;

/**
 * Client is a person who takes part in the natilleras, as returned by the API.
 */
export interface Client {
  readonly id: string;
  readonly name: string;
  /** Only digits and an optional leading +, e.g. "3001234567"; null when the client has none. */
  readonly phone: string | null;
}

/**
 * ClientDraft is the data needed to register a client.
 */
export interface ClientDraft {
  readonly name: string;
  readonly phone: string | null;
}

/**
 * ClientPage is one page of clients, ordered by name.
 */
export interface ClientPage {
  readonly items: readonly Client[];
  /** How many clients match the filter, across every page. */
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

/**
 * ClientQuery says which page of clients to list and what they must match.
 */
export interface ClientQuery {
  readonly page: number;
  readonly pageSize: number;
  /** Text the name (ignoring case and accents) or the phone must contain. */
  readonly search?: string;
  /** Only the clients that take part in this natillera. */
  readonly natilleraId?: string;
}

/**
 * Writes a phone number the way it is read in Colombia: "300 123 4567", or "+57 300 123 4567" with
 * the country code. Other numbers are written as they are.
 */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) {
    return '';
  }
  const local = /^(\+57)?(\d{3})(\d{3})(\d{4})$/.exec(phone);
  if (!local) {
    return phone;
  }
  const [, country, first, second, third] = local;
  return [country, first, second, third].filter(Boolean).join(' ');
}

/** Characters people write to make a phone number readable. */
const PHONE_SEPARATORS = /[\s().-]/g;

/**
 * Whether a phone number is valid for the API: 7 to 15 digits, optionally starting with +, once
 * spaces, dots, dashes and parentheses are removed.
 */
export function isValidPhone(phone: string): boolean {
  return /^\+?\d{7,15}$/.test(cleanPhone(phone));
}

/** A phone number as the API stores it: without spaces, dots, dashes or parentheses. */
export function cleanPhone(phone: string): string {
  return phone.replace(PHONE_SEPARATORS, '');
}

/** A name as the API stores it: without surrounding or repeated spaces. */
export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/**
 * Whether a client matches a search text the way the API does: the name ignoring case and accents,
 * or the phone by its digits.
 */
export function matchesSearch(client: Client, text: string): boolean {
  const term = foldText(text.trim());
  if (term === '') {
    return true;
  }
  const digits = text.replace(/\D/g, '');
  return (
    foldText(client.name).includes(term) || (digits !== '' && (client.phone ?? '').includes(digits))
  );
}

/** Orders clients by name the way the API does: ignoring case and accents. */
export function compareByName(first: Client, second: Client): number {
  return first.name.localeCompare(second.name, 'es', { sensitivity: 'base' });
}

function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('es');
}
