import type { Workbook } from 'exceljs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadWorkbook } from './excel-download';

describe('downloadWorkbook', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('downloads the workbook as an Excel file, with its title, author and date', async () => {
    URL.createObjectURL ??= () => '';
    URL.revokeObjectURL ??= () => undefined;
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:file');
    let fileName: string | undefined;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      fileName = this.download;
    });
    const createdAt = new Date(2026, 0, 15);
    let written: Workbook | undefined;

    await downloadWorkbook(
      document,
      { title: 'Clientes', createdAt, fileName: 'clientes-2026' },
      (workbook) => {
        written = workbook;
        workbook.addWorksheet('Clientes').addRow(['Ana']);
      },
    );

    expect(written?.title).toBe('Clientes');
    expect(written?.creator).toBe('Natiamigos');
    expect(written?.created).toBe(createdAt);
    expect(fileName).toBe('clientes-2026.xlsx');
    const blob = createUrl.mock.calls[0][0] as Blob;
    expect(blob.type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(blob.size).toBeGreaterThan(0);
  });
});
