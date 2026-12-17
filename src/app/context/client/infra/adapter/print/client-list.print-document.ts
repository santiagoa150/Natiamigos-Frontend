import { ClientList } from '../../../domain/client-list-exporter';
import { THEME_COLORS as C } from '../../../../../shared/ui/theme/theme-colors';
import { clientListContent } from '../list/client-list.content';

/**
 * The print styles: the same title band, table and colors as the Excel file, on A4 paper with small
 * margins and compact rows, so as many clients as possible fit on each page (about 40). Colors are
 * kept when printing, and the table header repeats on every page.
 */
const STYLES = `
  @page { size: A4 portrait; margin: 6mm 6mm 8mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; }
  body { font-family: 'Plus Jakarta Sans', 'Segoe UI', Calibri, Arial, sans-serif; color: ${C.secondary900}; font-size: 10pt; }
  .band { background: ${C.primary800}; color: ${C.white}; padding: 8pt 10pt 6pt; border-bottom: 2.5pt solid ${C.accent400}; border-radius: 4pt 4pt 0 0; }
  .band h1 { margin: 0; font-size: 16pt; letter-spacing: -0.2pt; }
  .band p { margin: 1pt 0 0; color: ${C.primary100}; font-size: 9.5pt; }
  .summary { display: flex; justify-content: space-between; align-items: baseline; padding: 5pt 2pt 6pt; }
  .summary strong { color: ${C.secondary700}; }
  .summary span { color: ${C.secondary500}; font-size: 8.5pt; font-style: italic; }
  table { width: 100%; border-collapse: collapse; }
  thead { display: table-header-group; }
  th { background: ${C.primary600}; color: ${C.white}; text-align: left; padding: 4pt 6pt; border-bottom: 1.5pt solid ${C.primary800}; }
  td { padding: 0 6pt; height: 18pt; border-bottom: 0.75pt solid ${C.secondary200}; vertical-align: middle; }
  tr { break-inside: avoid; }
  tbody tr:nth-child(even) td { background: ${C.primary50}; }
  .number { width: 9%; text-align: center; }
  td.number { color: ${C.secondary500}; }
  .name { width: 41%; }
  .phone { width: 19%; white-space: nowrap; }
  .notes { width: 31%; }
  .muted { color: ${C.secondary500}; font-style: italic; }
  .total { margin: 0; text-align: right; padding: 5pt 6pt; color: ${C.primary800}; font-weight: 700; border-top: 1.5pt solid ${C.primary600}; }
  .footer { margin: 2pt 0 0; color: ${C.secondary500}; font-size: 8pt; }
`;

/**
 * Writes the printable client list into a document. Every text is set as text (never as HTML), so
 * a client's name cannot inject markup.
 */
export function renderClientListDocument(document: Document, list: ClientList): void {
  const content = clientListContent(list);
  const element = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    options: { className?: string; text?: string } = {},
    children: Node[] = [],
  ): HTMLElementTagNameMap[K] => {
    const node = document.createElement(tag);
    if (options.className) {
      node.className = options.className;
    }
    if (options.text !== undefined) {
      node.textContent = options.text;
    }
    node.append(...children);
    return node;
  };

  document.documentElement.lang = 'es';
  document.title = content.fileName;
  document.head.append(element('style', { text: STYLES }));

  const columns = ['number', 'name', 'phone', 'notes'] as const;
  const header = element(
    'tr',
    {},
    content.headers.map((text, index) => element('th', { className: columns[index], text })),
  );
  const rows = content.rows.map((row) =>
    element('tr', {}, [
      element('td', { className: 'number', text: String(row.number) }),
      element('td', { className: 'name', text: row.name }),
      element('td', {
        className: row.phone ? 'phone' : 'phone muted',
        text: row.phone ?? content.noPhone,
      }),
      element('td', { className: 'notes' }),
    ]),
  );

  document.body.replaceChildren(
    element('header', { className: 'band' }, [
      element('h1', { text: content.title }),
      element('p', { text: content.subtitle }),
    ]),
    element('div', { className: 'summary' }, [
      element('strong', { text: content.summary }),
      element('span', { text: content.generated }),
    ]),
    element('table', {}, [element('thead', {}, [header]), element('tbody', {}, rows)]),
    element('p', { className: 'total', text: content.total }),
    element('p', { className: 'footer', text: content.footer }),
  );
}
