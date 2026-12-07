import { DOCUMENT, Injectable, inject } from '@angular/core';
import { downloadFile } from '../../../../../shared/infra/adapter/file/download-file';
import { ClientList, ClientListExporter } from '../../../domain/client-list-exporter';
import { clientListContent } from '../list/client-list.content';
import { writeClientList } from './client-list.workbook';

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * ExcelClientListExporter downloads a natillera's client list as an Excel file (.xlsx). The Excel
 * library is loaded only when a list is exported, so it does not weigh on the rest of the app.
 */
@Injectable()
export class ExcelClientListExporter extends ClientListExporter {
  private readonly document = inject(DOCUMENT);

  async export(list: ClientList): Promise<void> {
    // The browser build of the library is CommonJS: its classes come under `default`.
    const exceljs = await import('exceljs/dist/exceljs.min.js');
    const { Workbook } = exceljs.default ?? exceljs;

    const workbook = new Workbook();
    workbook.creator = 'Natiamigos';
    workbook.created = list.generatedAt;
    workbook.title = `Clientes de la natillera ${list.natilleraYear}`;
    writeClientList(workbook, list);

    const buffer = await workbook.xlsx.writeBuffer();
    downloadFile(
      this.document,
      new Blob([buffer], { type: XLSX_TYPE }),
      `${clientListContent(list).fileName}.xlsx`,
    );
  }
}
