import { Workbook } from 'exceljs/dist/exceljs.min.js';
import { describe, expect, it } from 'vitest';
import { writeClientList } from './client-list.workbook';

describe('writeClientList', () => {
  const workbook = new Workbook();
  const sheet = writeClientList(workbook, {
    natilleraYear: 2026,
    natilleraActive: true,
    clientLimit: 10,
    clients: [
      { id: '1', name: 'Ana Ruiz', phone: '3001234567' },
      { id: '2', name: 'Beto Gil', phone: null },
    ],
    generatedAt: new Date(2026, 11, 6),
  });

  it('titles the sheet with the natillera and its status', () => {
    expect(sheet.name).toBe('Natillera 2026');
    expect(sheet.getCell('A1').value).toBe('Natillera 2026');
    expect(sheet.getCell('A2').value).toBe('Listado de clientes · Activa');
    expect(sheet.getCell('A4').value).toBe('2 de 10 clientes posibles');
  });

  it('lists the clients under a filterable, frozen header', () => {
    expect(sheet.getRow(6).values).toEqual([undefined, 'N.º', 'Nombre', 'Teléfono', 'Notas']);
    expect(sheet.getRow(7).values).toEqual([undefined, 1, 'Ana Ruiz', '300 123 4567', '']);
    expect(sheet.getCell('C8').value).toBe('Sin teléfono');
    expect(sheet.autoFilter).toEqual({ from: { row: 6, column: 1 }, to: { row: 8, column: 4 } });
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 6 });
    expect(sheet.getCell('A9').value).toBe('Total: 2 clientes');
  });

  it('uses the theme colors and alternates the rows', () => {
    const argb = (cell: string) =>
      (sheet.getCell(cell).fill as { fgColor: { argb: string } }).fgColor.argb;
    expect(argb('A1')).toBe('FF145140');
    expect(argb('B6')).toBe('FF1A7D5F');
    expect(argb('B7')).toBe('FFFFFFFF');
    expect(argb('B8')).toBe('FFEFFAF5');
  });
});
