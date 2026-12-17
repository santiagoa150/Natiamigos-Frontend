import { DOCUMENT, Injectable, inject } from '@angular/core';
import { downloadWorkbook } from '../../../../../shared/infra/adapter/excel/excel-download';
import { ClientList, ClientListExporter } from '../../../domain/client-list-exporter';
import { clientListContent } from '../list/client-list.content';
import { writeClientList } from './client-list.workbook';

/**
 * ExcelClientListExporter downloads a natillera's client list as an Excel file (.xlsx).
 */
@Injectable()
export class ExcelClientListExporter extends ClientListExporter {
  private readonly document = inject(DOCUMENT);

  async export(list: ClientList): Promise<void> {
    await downloadWorkbook(
      this.document,
      {
        title: `Clientes de la natillera ${list.natilleraYear}`,
        createdAt: list.generatedAt,
        fileName: clientListContent(list).fileName,
      },
      (workbook) => writeClientList(workbook, list),
    );
  }
}
