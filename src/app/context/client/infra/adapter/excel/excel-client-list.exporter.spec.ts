import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { aClient } from '../../../../../../testing/fakes';
import { ExcelClientListExporter } from './excel-client-list.exporter';

describe('ExcelClientListExporter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('downloads the client list of a natillera as an Excel file', async () => {
    URL.createObjectURL ??= () => '';
    URL.revokeObjectURL ??= () => undefined;
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:file');
    let fileName = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      fileName = this.download;
    });
    TestBed.configureTestingModule({ providers: [ExcelClientListExporter] });

    await TestBed.inject(ExcelClientListExporter).export({
      natilleraYear: 2026,
      natilleraActive: true,
      clientLimit: 10,
      clients: [aClient()],
      generatedAt: new Date(2026, 2, 1),
    });

    expect(fileName).toMatch(/2026.*\.xlsx$/);
  });
});
