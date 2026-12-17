import { DOCUMENT, Injectable, inject } from '@angular/core';
import { downloadWorkbook } from '../../../../../shared/infra/adapter/excel/excel-download';
import { ConsolidatedExport, ConsolidatedExporter } from '../../../domain/consolidated-exporter';
import { consolidatedFileName, writeConsolidated } from './consolidated.workbook';

/**
 * ExcelConsolidatedExporter downloads a natillera's ledger as an Excel file (.xlsx).
 */
@Injectable()
export class ExcelConsolidatedExporter extends ConsolidatedExporter {
  private readonly document = inject(DOCUMENT);

  async export(ledger: ConsolidatedExport): Promise<void> {
    await downloadWorkbook(
      this.document,
      {
        title: `Consolidado de la natillera ${ledger.natilleraYear}`,
        createdAt: ledger.generatedAt,
        fileName: consolidatedFileName(ledger),
      },
      (workbook) => writeConsolidated(workbook, ledger),
    );
  }
}
