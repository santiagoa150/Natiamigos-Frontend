import { DOCUMENT, Injectable, inject } from '@angular/core';
import { ClientList, ClientListPrinter } from '../../../domain/client-list-exporter';
import { renderClientListDocument } from './client-list.print-document';

/** How long the hidden print frame is kept if the browser never reports the print dialog closed. */
const FRAME_LIFETIME_MS = 60_000;

/**
 * BrowserClientListPrinter prints a natillera's client list with the browser's print dialog, where
 * it can also be saved as PDF. The list is laid out in a hidden frame, like the Excel file, so the
 * page itself is not printed.
 */
@Injectable()
export class BrowserClientListPrinter extends ClientListPrinter {
  private readonly document = inject(DOCUMENT);

  print(list: ClientList): Promise<void> {
    return new Promise((resolve, reject) => {
      const frame = this.document.createElement('iframe');
      frame.setAttribute('aria-hidden', 'true');
      frame.tabIndex = -1;
      frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0';

      const remove = () => frame.remove();
      frame.onload = () => {
        const frameWindow = frame.contentWindow;
        const frameDocument = frame.contentDocument;
        if (!frameWindow || !frameDocument) {
          remove();
          reject(new Error('The print frame could not be created.'));
          return;
        }
        renderClientListDocument(frameDocument, list);
        frameWindow.addEventListener('afterprint', remove, { once: true });
        setTimeout(remove, FRAME_LIFETIME_MS);
        frameWindow.focus();
        frameWindow.print();
        resolve();
      };
      frame.srcdoc = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>';
      this.document.body.appendChild(frame);
    });
  }
}
