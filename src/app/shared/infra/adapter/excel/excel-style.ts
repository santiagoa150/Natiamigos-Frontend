import type { AddWorksheetOptions, Borders, Cell, Fill, Font, Worksheet } from 'exceljs';
import { THEME_COLORS, ThemeColor } from '../../../ui/theme/theme-colors';

/** The theme colors in the ARGB form Excel uses, e.g. "#1a7d5f" → "FF1A7D5F". */
export const EXCEL_COLOR = Object.fromEntries(
  Object.entries(THEME_COLORS).map(([name, hex]) => [name, `FF${hex.slice(1).toUpperCase()}`]),
) as Record<ThemeColor, string>;

const FONT = 'Calibri';

/** A solid background of the given ARGB color. */
export const excelFill = (argb: string): Fill => ({
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb },
});

/** The app's font (Calibri 11) in the given ARGB color, with any other font setting. */
export const excelFont = (argb: string, extra: Partial<Font> = {}): Partial<Font> => ({
  name: FONT,
  size: 11,
  color: { argb },
  ...extra,
});

/** A thin line of the given ARGB color on the four sides of a cell. */
export const excelGrid = (argb: string): Partial<Borders> => ({
  top: { style: 'thin', color: { argb } },
  bottom: { style: 'thin', color: { argb } },
  left: { style: 'thin', color: { argb } },
  right: { style: 'thin', color: { argb } },
});

/** A line of the given ARGB color under a cell. */
export const excelBottomBorder = (
  argb: string,
  style: 'thin' | 'medium' = 'thin',
): Partial<Borders> => ({ bottom: { style, color: { argb } } });

/** How a sheet with a title band and a table is shown and printed. */
export interface ExcelSheetLayout {
  /** The row of the table header: the rows above it and itself stay frozen and it repeats on every printed page. */
  readonly headerRow: number;
  /** The columns that stay frozen on the left. */
  readonly frozenColumns?: number;
  readonly orientation: 'portrait' | 'landscape';
  /** The left and right page margins, in inches. */
  readonly sideMargin: number;
  readonly defaultRowHeight: number;
  /** The text printed on the left of every page footer; the page number goes on the right. */
  readonly footer: string;
}

/**
 * The options of a sheet laid out the app's way: brand-colored tab, no grid lines, frozen header,
 * printed on A4 at the page width with the header repeated on every page and the page number in
 * the footer.
 */
export function excelSheetOptions(layout: ExcelSheetLayout): Partial<AddWorksheetOptions> {
  return {
    properties: {
      tabColor: { argb: EXCEL_COLOR.primary600 },
      defaultRowHeight: layout.defaultRowHeight,
    },
    views: [
      {
        state: 'frozen',
        ...(layout.frozenColumns ? { xSplit: layout.frozenColumns } : {}),
        ySplit: layout.headerRow,
        showGridLines: false,
      },
    ],
    pageSetup: {
      paperSize: 9,
      orientation: layout.orientation,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      printTitlesRow: `${layout.headerRow}:${layout.headerRow}`,
      margins: {
        left: layout.sideMargin,
        right: layout.sideMargin,
        top: 0.3,
        bottom: 0.4,
        header: 0.15,
        footer: 0.15,
      },
    },
    headerFooter: { oddFooter: `&L&8${layout.footer}&R&8Página &P de &N` },
  };
}

/**
 * Merges the first columns of a row into one full-width colored band, as the title bands on top of
 * the sheets.
 * @returns The band's cell, to write its text.
 */
export function excelBand(
  sheet: Worksheet,
  row: number,
  columns: number,
  height: number,
  argb: string,
): Cell {
  sheet.mergeCells(row, 1, row, columns);
  sheet.getRow(row).height = height;
  const cell = sheet.getCell(row, 1);
  cell.fill = excelFill(argb);
  return cell;
}
