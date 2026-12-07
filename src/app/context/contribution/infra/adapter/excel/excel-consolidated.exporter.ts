import { DOCUMENT, Injectable, inject } from '@angular/core';
import { downloadFile } from '../../../../../shared/infra/adapter/file/download-file';
import { ConsolidatedExport, ConsolidatedExporter } from '../../../domain/consolidated-exporter';
import { consolidatedFileName, writeConsolidated } from './consolidated.workbook';

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * ExcelConsolidatedExporter downloads a natillera's ledger as an Excel file (.xlsx). The Excel
 * library is loaded only when a ledger is exported, so it does not weigh on the rest of the app.
 */
@Injectable()
export class ExcelConsolidatedExporter extends ConsolidatedExporter {
  private readonly document = inject(DOCUMENT);

  async export(ledger: ConsolidatedExport): Promise<void> {
    // The browser build of the library is CommonJS: its classes come under `default`.
    const exceljs = await import('exceljs/dist/exceljs.min.js');
    const { Workbook } = exceljs.default ?? exceljs;

    const workbook = new Workbook();
    workbook.creator = 'Natiamigos';
    workbook.created = ledger.generatedAt;
    workbook.title = `Consolidado de la natillera ${ledger.natilleraYear}`;
    writeConsolidated(workbook, ledger);

    const buffer = await workbook.xlsx.writeBuffer();
    downloadFile(
      this.document,
      new Blob([buffer], { type: XLSX_TYPE }),
      `${consolidatedFileName(ledger)}.xlsx`,
    );
  }
}
