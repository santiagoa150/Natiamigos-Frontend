import type { Borders, Fill, Font, Workbook, Worksheet } from 'exceljs';
import { MONTHS, rowTotal, monthTotals } from '../../../domain/consolidated';
import { ConsolidatedExport } from '../../../domain/consolidated-exporter';

/** The theme colors (src/styles.css) in the ARGB form Excel uses. */
const COLOR = {
  primary50: 'FFEFFAF5',
  primary100: 'FFD8F3E6',
  primary600: 'FF1A7D5F',
  primary800: 'FF145140',
  accent50: 'FFFEFAEC',
  accent400: 'FFF4B52C',
  accent700: 'FFAD4F0F',
  secondary100: 'FFEDF1EF',
  secondary200: 'FFDCE3E0',
  secondary500: 'FF6B7A74',
  secondary700: 'FF414C48',
  secondary900: 'FF1B211F',
  white: 'FFFFFFFF',
} as const;

const FONT = 'Calibri';
const HEADER_ROW = 5;
const FIRST_MONTH_COLUMN = 3;
const TOTAL_COLUMN = FIRST_MONTH_COLUMN + MONTHS.length;
/** Accounting format, as the natillera's own sheet: "$" on the left and the pesos on the right. */
const PESOS = '_-"$"* #,##0_-;-"$"* #,##0_-;_-"$"* "-"_-;_-@_-';

const MONTH_NAMES = [
  'ENERO',
  'FEBRERO',
  'MARZO',
  'ABRIL',
  'MAYO',
  'JUNIO',
  'JULIO',
  'AGOSTO',
  'SEPTIEMBRE',
  'OCTUBRE',
  'NOVIEMBRE',
];

const fill = (argb: string): Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const font = (argb: string, extra: Partial<Font> = {}): Partial<Font> => ({
  name: FONT,
  size: 11,
  color: { argb },
  ...extra,
});
const grid = (argb: string): Partial<Borders> => ({
  top: { style: 'thin', color: { argb } },
  bottom: { style: 'thin', color: { argb } },
  left: { style: 'thin', color: { argb } },
  right: { style: 'thin', color: { argb } },
});

/** The letter of a column of the sheet, e.g. 3 → "C". */
const letter = (column: number): string => String.fromCharCode(64 + column);

/** The name the downloaded file gets, without extension. */
export function consolidatedFileName(ledger: ConsolidatedExport): string {
  return `consolidado-natillera-${ledger.natilleraYear}`;
}

/**
 * Writes the ledger of a natillera into a new sheet of the workbook, laid out like the sheet the
 * natillera kept by hand: one row per client with its number, its name, what it paid each month
 * from January to November and its total, and a row with the total of each month. The totals are
 * SUM formulas, so the file keeps adding up if it is edited in Excel. Amounts under the natillera's
 * minimum are marked.
 */
export function writeConsolidated(workbook: Workbook, ledger: ConsolidatedExport): Worksheet {
  const year = ledger.natilleraYear;
  const sheet = workbook.addWorksheet(`Consolidado ${year}`, {
    properties: { tabColor: { argb: COLOR.primary600 }, defaultRowHeight: 20 },
    views: [{ state: 'frozen', xSplit: 2, ySplit: HEADER_ROW, showGridLines: false }],
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      printTitlesRow: `${HEADER_ROW}:${HEADER_ROW}`,
      margins: { left: 0.2, right: 0.2, top: 0.3, bottom: 0.4, header: 0.15, footer: 0.15 },
    },
    headerFooter: { oddFooter: `&L&8Natiamigos · Natillera ${year}&R&8Página &P de &N` },
  });
  sheet.columns = [
    { width: 6 },
    { width: 36 },
    ...MONTHS.map(() => ({ width: 14 })),
    { width: 16 },
  ];

  const band = (row: number, height: number, argb: string) => {
    sheet.mergeCells(row, 1, row, TOTAL_COLUMN);
    sheet.getRow(row).height = height;
    sheet.getCell(row, 1).fill = fill(argb);
    return sheet.getCell(row, 1);
  };

  const title = band(1, 34, COLOR.primary800);
  title.value = `Natillera ${year}`;
  title.font = font(COLOR.white, { size: 20, bold: true });
  title.alignment = { vertical: 'bottom', indent: 1 };

  const subtitle = band(2, 22, COLOR.primary800);
  const status = ledger.natilleraActive ? 'Activa' : 'Finalizada';
  const generated = ledger.generatedAt.toLocaleDateString('es-CO', { dateStyle: 'long' });
  subtitle.value = `Consolidado de abonos · ${status} · Generado el ${generated}`;
  subtitle.font = font(COLOR.primary100);
  subtitle.alignment = { vertical: 'top', indent: 1 };

  band(3, 5, COLOR.accent400);
  sheet.getRow(4).height = 8;

  // Header
  const header = sheet.getRow(HEADER_ROW);
  header.values = ['N.º', 'NATILLERA INTEGRANTES', ...MONTH_NAMES, 'TOTAL'];
  header.height = 26;
  header.eachCell((cell, column) => {
    const isTotal = column === TOTAL_COLUMN;
    cell.fill = fill(isTotal ? COLOR.primary800 : COLOR.primary600);
    cell.font = font(COLOR.white, { bold: true, size: 10 });
    cell.alignment = {
      vertical: 'middle',
      horizontal: column === 2 ? 'left' : 'center',
      indent: column === 2 ? 1 : 0,
    };
    cell.border = grid(COLOR.primary800);
  });

  // Clients
  const firstRow = HEADER_ROW + 1;
  ledger.rows.forEach((client, index) => {
    const rowNumber = firstRow + index;
    const row = sheet.getRow(rowNumber);
    row.getCell(1).value = client.number;
    row.getCell(2).value = client.name;
    client.amounts.forEach((amount, month) => {
      row.getCell(FIRST_MONTH_COLUMN + month).value = amount;
    });
    row.getCell(TOTAL_COLUMN).value = {
      formula: `SUM(${letter(FIRST_MONTH_COLUMN)}${rowNumber}:${letter(TOTAL_COLUMN - 1)}${rowNumber})`,
      result: rowTotal(client),
    };

    const striped = index % 2 === 1;
    for (let column = 1; column <= TOTAL_COLUMN; column++) {
      const cell = row.getCell(column);
      const amount =
        column >= FIRST_MONTH_COLUMN && column < TOTAL_COLUMN
          ? client.amounts[column - FIRST_MONTH_COLUMN]
          : null;
      const belowMinimum = amount !== null && amount < ledger.minimumMonthlyContribution;
      cell.border = grid(COLOR.secondary200);
      cell.alignment = { vertical: 'middle', indent: column === 2 ? 1 : 0 };
      cell.font = font(belowMinimum ? COLOR.accent700 : COLOR.secondary900);
      cell.fill = fill(belowMinimum ? COLOR.accent50 : striped ? COLOR.primary50 : COLOR.white);
      if (column >= FIRST_MONTH_COLUMN) {
        cell.numFmt = PESOS;
      }
    }
    const numberCell = row.getCell(1);
    numberCell.fill = fill(COLOR.secondary100);
    numberCell.font = font(COLOR.secondary500, { size: 10 });
    numberCell.alignment = { vertical: 'middle', horizontal: 'center' };
    const total = row.getCell(TOTAL_COLUMN);
    total.font = font(COLOR.primary800, { bold: true });
    total.fill = fill(COLOR.primary100);
  });

  // Totals of each month
  const lastRow = firstRow + Math.max(ledger.rows.length, 1) - 1;
  const totalsRow = sheet.getRow(lastRow + 1);
  totalsRow.height = 24;
  sheet.mergeCells(lastRow + 1, 1, lastRow + 1, 2);
  totalsRow.getCell(1).value = 'TOTAL';
  const totals = monthTotals(ledger.rows);
  for (let column = FIRST_MONTH_COLUMN; column <= TOTAL_COLUMN; column++) {
    const range = `${letter(column)}${firstRow}:${letter(column)}${lastRow}`;
    const result =
      column === TOTAL_COLUMN
        ? totals.reduce((sum, value) => sum + value, 0)
        : totals[column - FIRST_MONTH_COLUMN];
    totalsRow.getCell(column).value = { formula: `SUM(${range})`, result };
    totalsRow.getCell(column).numFmt = PESOS;
  }
  totalsRow.eachCell({ includeEmpty: true }, (cell, column) => {
    cell.fill = fill(column === TOTAL_COLUMN ? COLOR.primary800 : COLOR.primary600);
    cell.font = font(COLOR.white, { bold: true });
    cell.border = grid(COLOR.primary800);
    cell.alignment = {
      vertical: 'middle',
      horizontal: column <= 2 ? 'right' : undefined,
      indent: column <= 2 ? 1 : 0,
    };
  });

  if (ledger.rows.length > 0) {
    sheet.autoFilter = {
      from: { row: HEADER_ROW, column: 1 },
      to: { row: lastRow, column: TOTAL_COLUMN },
    };
  }
  return sheet;
}
