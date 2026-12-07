import { formatPhone } from '../../../domain/client';
import { ClientList } from '../../../domain/client-list-exporter';

/**
 * The theme colors (src/styles.css) used by the downloaded and printed client lists, so they look
 * like the app.
 */
export const CLIENT_LIST_COLORS = {
  primary50: '#effaf5',
  primary100: '#d8f3e6',
  primary600: '#1a7d5f',
  primary800: '#145140',
  accent400: '#f4b52c',
  secondary200: '#dce3e0',
  secondary500: '#6b7a74',
  secondary700: '#414c48',
  secondary900: '#1b211f',
  white: '#ffffff',
} as const;

/** One client of the list, as it is written. */
export interface ClientListRow {
  readonly number: number;
  readonly name: string;
  /** The phone as it is read, or null when the client has none. */
  readonly phone: string | null;
}

/**
 * ClientListContent is what a client list says, the same in the Excel file and on paper.
 */
export interface ClientListContent {
  readonly fileName: string;
  readonly title: string;
  readonly subtitle: string;
  readonly summary: string;
  readonly generated: string;
  readonly headers: readonly [string, string, string, string];
  readonly noPhone: string;
  readonly rows: readonly ClientListRow[];
  readonly total: string;
  readonly footer: string;
}

/**
 * Writes the texts of a natillera's client list.
 */
export function clientListContent(list: ClientList): ClientListContent {
  const year = list.natilleraYear;
  const count = list.clients.length;
  return {
    fileName: `clientes-natillera-${year}`,
    title: `Natillera ${year}`,
    subtitle: `Listado de clientes · ${list.natilleraActive ? 'Activa' : 'Finalizada'}`,
    summary: `${count} de ${list.clientLimit} clientes posibles`,
    generated: `Generado el ${list.generatedAt.toLocaleDateString('es-CO', { dateStyle: 'long' })}`,
    headers: ['N.º', 'Nombre', 'Teléfono', 'Notas'],
    noPhone: 'Sin teléfono',
    rows: list.clients.map((client, index) => ({
      number: index + 1,
      name: client.name,
      phone: client.phone ? formatPhone(client.phone) : null,
    })),
    total: `Total: ${count} ${count === 1 ? 'cliente' : 'clientes'}`,
    footer: `Natiamigos · Natillera ${year}`,
  };
}
