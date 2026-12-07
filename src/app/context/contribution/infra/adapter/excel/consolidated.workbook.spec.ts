import { Workbook } from 'exceljs/dist/exceljs.min.js';
import { describe, expect, it } from 'vitest';
import { ledgerRows } from '../../../domain/consolidated';
import { consolidatedFileName, writeConsolidated } from './consolidated.workbook';

describe('writeConsolidated', () => {
  const ledger = {
    natilleraYear: 2026,
    natilleraActive: true,
    minimumMonthlyContribution: 50000,
    rows: ledgerRows({
      natilleraId: 'n',
      clients: [
        { id: 'a', name: 'Ana Ruiz', phone: null, contributions: [{ month: 1, amount: 30000 }] },
        {
          id: 'b',
          name: 'Beto Gil',
          phone: null,
          contributions: [
            { month: 1, amount: 100000 },
            { month: 11, amount: 50000 },
          ],
        },
      ],
    }),
    generatedAt: new Date(2026, 11, 7),
  };
  const sheet = writeConsolidated(new Workbook(), ledger);

  it('names the file and the sheet after the natillera', () => {
    expect(consolidatedFileName(ledger)).toBe('consolidado-natillera-2026');
    expect(sheet.name).toBe('Consolidado 2026');
    expect(sheet.getCell('A1').value).toBe('Natillera 2026');
  });

  it('lays out the clients month by month, like the natillera sheet', () => {
    expect(sheet.getRow(5).values).toEqual([
      undefined,
      'N.º',
      'NATILLERA INTEGRANTES',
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
      'TOTAL',
    ]);
    expect(sheet.getCell('B6').value).toBe('Ana Ruiz');
    expect(sheet.getCell('C6').value).toBe(30000);
    expect(sheet.getCell('D6').value).toBeNull();
    expect(sheet.getCell('M7').value).toBe(50000);
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', xSplit: 2, ySplit: 5 });
  });

  it('adds up with formulas, so the file keeps adding up in Excel', () => {
    expect(sheet.getCell('N7').value).toEqual({ formula: 'SUM(C7:M7)', result: 150000 });
    expect(sheet.getCell('C8').value).toEqual({ formula: 'SUM(C6:C7)', result: 130000 });
    expect(sheet.getCell('N8').value).toEqual({ formula: 'SUM(N6:N7)', result: 180000 });
    expect(sheet.getCell('A8').value).toBe('TOTAL');
  });

  it('marks the contributions under the minimum', () => {
    const argb = (cell: string) =>
      (sheet.getCell(cell).fill as { fgColor: { argb: string } }).fgColor.argb;
    expect(argb('C6')).toBe('FFFEFAEC');
    expect(argb('C7')).toBe('FFEFFAF5');
  });
});
