import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aClient } from '../../../../../../testing/fakes';
import { ClientList } from '../../../domain/client-list-exporter';
import { BrowserClientListPrinter } from './browser-client-list.printer';

const list: ClientList = {
  natilleraYear: 2026,
  natilleraActive: true,
  clientLimit: 10,
  clients: [aClient({ name: 'Ana Pérez' })],
  generatedAt: new Date(2026, 2, 1),
};

/** Keeps the frame the printer creates, and lets the test decide when it loads. */
function captureFrame(changes: (frame: HTMLIFrameElement) => void = () => undefined) {
  const create = document.createElement.bind(document);
  let onload: (() => void) | null = null;
  let frame: HTMLIFrameElement | undefined;
  vi.spyOn(document, 'createElement').mockImplementationOnce((tag: string) => {
    frame = create(tag) as HTMLIFrameElement;
    Object.defineProperty(frame, 'onload', {
      set: (handler: () => void) => (onload = handler),
      get: () => onload,
    });
    changes(frame);
    return frame;
  });
  return {
    frame: () => frame!,
    load: () => onload!(),
  };
}

describe('BrowserClientListPrinter', () => {
  let printer: BrowserClientListPrinter;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [BrowserClientListPrinter] });
    printer = TestBed.inject(BrowserClientListPrinter);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.querySelectorAll('iframe').forEach((frame) => frame.remove());
  });

  it('prints the list from a hidden frame, removed once the print dialog closes', async () => {
    const { frame, load } = captureFrame();
    const printing = printer.print(list);
    const print = vi.fn();
    frame().contentWindow!.print = print;
    frame().contentWindow!.focus = vi.fn();

    load();
    await printing;

    expect(frame().getAttribute('aria-hidden')).toBe('true');
    expect(frame().contentDocument!.body.textContent).toContain('Ana Pérez');
    expect(print).toHaveBeenCalled();

    frame().contentWindow!.dispatchEvent(new Event('afterprint'));

    expect(frame().isConnected).toBe(false);
  });

  it('removes the frame after a while if the browser never says the dialog closed', async () => {
    vi.useFakeTimers();
    const { frame, load } = captureFrame();
    const printing = printer.print(list);
    frame().contentWindow!.print = vi.fn();
    frame().contentWindow!.focus = vi.fn();

    load();
    await printing;
    expect(frame().isConnected).toBe(true);
    vi.advanceTimersByTime(60_000);

    expect(frame().isConnected).toBe(false);
  });

  it('fails when the frame cannot be used', async () => {
    const { frame, load } = captureFrame((each) =>
      Object.defineProperty(each, 'contentWindow', { value: null }),
    );
    const printing = printer.print(list);

    load();

    await expect(printing).rejects.toThrow('The print frame could not be created.');
    expect(frame().isConnected).toBe(false);
  });
});
