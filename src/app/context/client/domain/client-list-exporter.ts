import { Client } from './client';

/**
 * ClientList is the list of clients of one natillera, ready to be exported.
 */
export interface ClientList {
  readonly natilleraYear: number;
  readonly natilleraActive: boolean;
  readonly clientLimit: number;
  /** Ordered by name. */
  readonly clients: readonly Client[];
  readonly generatedAt: Date;
}

/**
 * ClientListExporter is the port that turns a natillera's client list into a file the user
 * downloads.
 */
export abstract class ClientListExporter {
  abstract export(list: ClientList): Promise<void>;
}

/**
 * ClientListPrinter is the port that prints a natillera's client list (or saves it as PDF from the
 * print dialog).
 */
export abstract class ClientListPrinter {
  abstract print(list: ClientList): Promise<void>;
}
