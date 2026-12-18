import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExcelConsolidatedExporter } from './excel-consolidated.exporter';

describe('ExcelConsolidatedExporter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('downloads the ledger of a natillera as an Excel file', async () => {
    URL.createObjectURL ??= () => '';
    URL.revokeObjectURL ??= () => undefined;
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:file');
    let fileName = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      fileName = this.download;
    });
    TestBed.configureTestingModule({ providers: [ExcelConsolidatedExporter] });

    await TestBed.inject(ExcelConsolidatedExporter).export({
      natilleraYear: 2026,
      natilleraActive: true,
      minimumMonthlyContribution: 50000,
      rows: [
        { number: 1, clientId: 'c1', name: 'Ana', phone: null, amounts: Array(11).fill(null) },
      ],
      generatedAt: new Date(2026, 2, 1),
    });

    expect(fileName).toMatch(/2026.*\.xlsx$/);
  });
});
