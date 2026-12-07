import { describe, expect, it } from 'vitest';
import { renderClientListDocument } from './client-list.print-document';

describe('renderClientListDocument', () => {
  const document = window.document.implementation.createHTMLDocument();
  renderClientListDocument(document, {
    natilleraYear: 2026,
    natilleraActive: false,
    clientLimit: 10,
    clients: [
      { id: '1', name: '<img src=x onerror=alert(1)>', phone: '3001234567' },
      { id: '2', name: 'Beto Gil', phone: null },
    ],
    generatedAt: new Date(2026, 11, 6),
  });
  const rows = [...document.querySelectorAll('tbody tr')].map((row) =>
    [...row.querySelectorAll('td')].map((cell) => cell.textContent),
  );

  it('names the document like the Excel file, so the PDF gets the same name', () => {
    expect(document.title).toBe('clientes-natillera-2026');
    expect(document.querySelector('h1')?.textContent).toBe('Natillera 2026');
    expect(document.querySelector('.band p')?.textContent).toBe('Listado de clientes · Finalizada');
  });

  it('lists every client with an empty notes column and the total', () => {
    expect([...document.querySelectorAll('th')].map((cell) => cell.textContent)).toEqual([
      'N.º',
      'Nombre',
      'Teléfono',
      'Notas',
    ]);
    expect(rows).toEqual([
      ['1', '<img src=x onerror=alert(1)>', '300 123 4567', ''],
      ['2', 'Beto Gil', 'Sin teléfono', ''],
    ]);
    expect(document.querySelector('.total')?.textContent).toBe('Total: 2 clientes');
  });

  it('writes names as text, never as markup', () => {
    expect(document.querySelector('tbody img')).toBeNull();
  });

  it('prints on A4 with small margins, keeping the colors', () => {
    const styles = document.querySelector('style')?.textContent ?? '';
    expect(styles).toContain('@page { size: A4 portrait; margin: 6mm 6mm 8mm; }');
    expect(styles).toContain('print-color-adjust: exact');
  });
});
