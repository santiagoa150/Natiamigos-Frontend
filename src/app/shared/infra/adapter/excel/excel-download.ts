import type { Workbook } from 'exceljs';
import { downloadFile } from '../file/download-file';

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** What the downloaded workbook is about. */
export interface ExcelFile {
  /** The workbook's title (in its properties). */
  readonly title: string;
  readonly createdAt: Date;
  /** The name the file is saved with, without extension. */
  readonly fileName: string;
}

/**
 * Builds a workbook and makes the browser download it as an Excel file (.xlsx). The Excel library
 * is loaded only here, when a file is exported, so it does not weigh on the rest of the app. Only
 * call it from a user action in the browser.
 * @param document - The page's document.
 * @param file - The workbook's title, date and file name.
 * @param write - Writes the content into the new workbook.
 */
export async function downloadWorkbook(
  document: Document,
  file: ExcelFile,
  write: (workbook: Workbook) => void,
): Promise<void> {
  // The browser build of the library is CommonJS: its classes come under `default`.
  const exceljs = await import('exceljs/dist/exceljs.min.js');
  const { Workbook } = exceljs.default ?? exceljs;

  const workbook = new Workbook();
  workbook.creator = 'Natiamigos';
  workbook.created = file.createdAt;
  workbook.title = file.title;
  write(workbook);

  const buffer = await workbook.xlsx.writeBuffer();
  downloadFile(document, new Blob([buffer], { type: XLSX_TYPE }), `${file.fileName}.xlsx`);
}
