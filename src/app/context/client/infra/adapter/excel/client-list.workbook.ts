import type { Workbook, Worksheet } from 'exceljs';
import {
  EXCEL_COLOR as COLOR,
  excelBand,
  excelBottomBorder as bottomBorder,
  excelFill as fill,
  excelFont as font,
  excelSheetOptions,
} from '../../../../../shared/infra/adapter/excel/excel-style';
import { ClientList } from '../../../domain/client-list-exporter';
import { clientListContent } from '../list/client-list.content';

const COLUMNS = 4;
const HEADER_ROW = 6;

/**
 * Writes the client list of a natillera into a new sheet of the workbook: a title band in the brand
 * colors, a summary line and a table (number, name, phone and an empty notes column to fill in by
 * hand) with filters, a frozen header and alternating rows, set up to print on the page width.
 */
export function writeClientList(workbook: Workbook, list: ClientList): Worksheet {
  const content = clientListContent(list);
  const sheet = workbook.addWorksheet(
    content.title,
    excelSheetOptions({
      headerRow: HEADER_ROW,
      orientation: 'portrait',
      sideMargin: 0.25,
      defaultRowHeight: 22,
      footer: content.footer,
    }),
  );
  sheet.columns = [
    { key: 'number', width: 8 },
    { key: 'name', width: 42 },
    { key: 'phone', width: 20 },
    { key: 'notes', width: 38 },
  ];

  const band = (row: number, height: number, argb: string) =>
    excelBand(sheet, row, COLUMNS, height, argb);

  // Title band
  const title = band(1, 36, COLOR.primary800);
  title.value = content.title;
  title.font = font(COLOR.white, { size: 20, bold: true });
  title.alignment = { vertical: 'bottom', indent: 1 };

  const subtitle = band(2, 22, COLOR.primary800);
  subtitle.value = content.subtitle;
  subtitle.font = font(COLOR.primary100, { size: 11 });
  subtitle.alignment = { vertical: 'top', indent: 1 };

  band(3, 5, COLOR.accent400);

  // Summary
  const summaryRow = sheet.getRow(4);
  summaryRow.height = 26;
  sheet.mergeCells(4, 1, 4, 2);
  const count = sheet.getCell(4, 1);
  count.value = content.summary;
  count.font = font(COLOR.secondary700, { bold: true });
  count.alignment = { vertical: 'middle', indent: 1 };
  sheet.mergeCells(4, 3, 4, 4);
  const generated = sheet.getCell(4, 3);
  generated.value = content.generated;
  generated.font = font(COLOR.secondary500, { size: 10, italic: true });
  generated.alignment = { vertical: 'middle', horizontal: 'right' };
  sheet.getRow(5).height = 8;

  // Table header
  const header = sheet.getRow(HEADER_ROW);
  header.values = [...content.headers];
  header.height = 26;
  header.eachCell((cell, column) => {
    cell.fill = fill(COLOR.primary600);
    cell.font = font(COLOR.white, { bold: true });
    cell.alignment = {
      vertical: 'middle',
      horizontal: column === 1 ? 'center' : 'left',
      indent: column === 1 ? 0 : 1,
    };
    cell.border = bottomBorder(COLOR.primary800, 'medium');
  });

  // Clients
  content.rows.forEach((client, index) => {
    const row = sheet.addRow({
      number: client.number,
      name: client.name,
      phone: client.phone ?? content.noPhone,
      notes: '',
    });
    const striped = index % 2 === 1;
    for (let column = 1; column <= COLUMNS; column++) {
      const cell = row.getCell(column);
      cell.fill = fill(striped ? COLOR.primary50 : COLOR.white);
      cell.border = bottomBorder(COLOR.secondary200);
      cell.alignment = { vertical: 'middle', indent: column === 1 ? 0 : 1 };
      cell.font = font(COLOR.secondary900);
    }
    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(1).font = font(COLOR.secondary500);
    if (!client.phone) {
      row.getCell(3).font = font(COLOR.secondary500, { italic: true });
    }
  });

  const lastClientRow = HEADER_ROW + content.rows.length;
  sheet.autoFilter = {
    from: { row: HEADER_ROW, column: 1 },
    to: { row: lastClientRow, column: COLUMNS },
  };

  // Total
  const total = sheet.getRow(lastClientRow + 1);
  total.height = 26;
  sheet.mergeCells(lastClientRow + 1, 1, lastClientRow + 1, COLUMNS);
  const totalCell = total.getCell(1);
  totalCell.value = content.total;
  totalCell.font = font(COLOR.primary800, { bold: true });
  totalCell.alignment = { vertical: 'middle', horizontal: 'right', indent: 1 };
  totalCell.border = { top: { style: 'medium', color: { argb: COLOR.primary600 } } };

  return sheet;
}
