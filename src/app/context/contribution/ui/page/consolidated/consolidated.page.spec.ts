import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { NEVER, Observable, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aNatillera, button, textOf } from '../../../../../../testing/fakes';
import { InMemoryNatilleraRepository, failWith } from '../../../../../../testing/repositories';
import { ErrorReporter } from '../../../../../shared/domain/error/error-reporter';
import { NatilleraStore } from '../../../../natillera/app/natillera.store';
import { NatilleraRepository } from '../../../../natillera/domain/natillera.repository';
import { SystemModuleStore } from '../../../../system-module/app/system-module.store';
import { ContributionSheet } from '../../../app/contribution-sheet';
import { Consolidated } from '../../../domain/consolidated';
import { ConsolidatedExporter } from '../../../domain/consolidated-exporter';
import { ContributionRepository } from '../../../domain/contribution.repository';
import { ConsolidatedGrid } from '../../organism/consolidated-grid/consolidated-grid.organism';
import { ConsolidatedPage } from './consolidated.page';

const consolidated = (natilleraId: string): Consolidated => ({
  natilleraId,
  clients: [
    { id: 'c1', name: 'Ana Pérez', phone: null, contributions: [{ month: 1, amount: 50000 }] },
    { id: 'c2', name: 'Beto Gómez', phone: null, contributions: [] },
  ],
});

describe('ConsolidatedPage', () => {
  let natilleras: InMemoryNatilleraRepository;
  let canSeeNatilleras: boolean;
  const contributions = {
    getConsolidated: vi.fn<(id: string) => Observable<Consolidated>>(),
    record: vi.fn(() => of(undefined)),
    clear: vi.fn(() => of(undefined)),
  };
  const exporter = { export: vi.fn(() => Promise.resolve()) };
  const reporter = { error: vi.fn(), warn: vi.fn() };
  let fixture: ComponentFixture<ConsolidatedPage>;

  beforeEach(() => {
    vi.clearAllMocks();
    canSeeNatilleras = true;
    contributions.getConsolidated.mockImplementation((id) => of(consolidated(id)));
    natilleras = new InMemoryNatilleraRepository([
      aNatillera({ id: 'n26', year: 2026, clientIds: ['c1', 'c2'] }),
      aNatillera({ id: 'n25', year: 2025, status: 'FINISHED' }),
    ]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: NatilleraRepository, useValue: natilleras },
        { provide: ContributionRepository, useValue: contributions },
        { provide: ConsolidatedExporter, useValue: exporter },
        { provide: ErrorReporter, useValue: reporter },
        { provide: SystemModuleStore, useValue: { isEnabled: () => canSeeNatilleras } },
      ],
    });
  });

  async function render(load = true, settle = true) {
    if (load) {
      await TestBed.inject(NatilleraStore).load();
    }
    fixture = TestBed.createComponent(ConsolidatedPage);
    if (settle) {
      await fixture.whenStable();
    } else {
      // A request that never answers keeps the page from settling.
      fixture.detectChanges();
    }
  }

  const text = () => textOf(fixture);
  const stable = () => fixture.whenStable();
  const sheet = () => fixture.debugElement.injector.get(ContributionSheet);

  it('shows a placeholder while the natilleras load', async () => {
    await render(false);

    expect(text()).toContain('Cargando abonos…');
  });

  it('shows the ledger of the active natillera, keeping the page scrollbar while open', async () => {
    await render();

    expect(text()).toContain('Ana Pérez');
    expect(text()).toContain('Beto Gómez');
    expect(contributions.getConsolidated).toHaveBeenCalledWith('n26');
    expect(document.documentElement.style.overflowY).toBe('scroll');

    fixture.destroy();

    expect(document.documentElement.style.overflowY).toBe('');
  });

  it('shows the ledger of a finished natillera chosen in the top bar', async () => {
    await render();

    TestBed.inject(NatilleraStore).select(2025);
    await stable();

    expect(contributions.getConsolidated).toHaveBeenLastCalledWith('n25');
  });

  it('says there is no active natillera, linking to it for roles that can see it', async () => {
    natilleras.natilleras = [];
    await render();

    expect(text()).toContain('No hay una natillera activa');
    expect(text()).toContain('Ir a la natillera');
  });

  it('does not link to the natillera for other roles', async () => {
    natilleras.natilleras = [];
    canSeeNatilleras = false;
    await render();

    expect(text()).not.toContain('Ir a la natillera');
  });

  it('offers to try again when the natilleras could not be loaded', async () => {
    vi.spyOn(natilleras, 'getAll').mockReturnValueOnce(throwError(() => new Error('offline')));
    await render();

    button(fixture, 'Reintentar').click();
    await stable();

    expect(text()).toContain('Ana Pérez');
  });

  it('offers to try again when the ledger could not be loaded', async () => {
    contributions.getConsolidated.mockReturnValueOnce(failWith(500));
    await render();

    button(fixture, 'Reintentar').click();
    await stable();

    expect(text()).toContain('Ana Pérez');
  });

  it('shows a placeholder while the ledger loads', async () => {
    contributions.getConsolidated.mockReturnValueOnce(NEVER);
    await render(true, false);

    expect(text()).toContain('Cargando abonos…');
  });

  it.each([
    [409, 'ya no participa en ella'],
    [404, 'la natillera ya no existe'],
    [403, 'Tu rol no tiene permiso para registrar abonos'],
    [400, 'el valor no es válido'],
    [0, 'Revisa tu conexión'],
    [408, 'Revisa tu conexión'],
    [500, 'Inténtalo de nuevo en unos minutos'],
  ])('explains why a contribution could not be saved (%s)', async (statusCode, message) => {
    await render();

    sheet().failure.set({ name: 'Ana Pérez', month: 3, statusCode });
    await stable();

    expect(text()).toContain(message);
  });

  it('dismisses or reloads after a failure', async () => {
    await render();
    sheet().failure.set({ name: 'Ana Pérez', month: 3, statusCode: 500 });
    await stable();

    fixture.debugElement.query(By.css('[aria-label="Cerrar aviso"]')).nativeElement.click();
    await stable();
    expect(sheet().failure()).toBeNull();

    sheet().failure.set({ name: 'Ana Pérez', month: 3, statusCode: 500 });
    await stable();
    button(fixture, 'Recargar').click();
    await stable();

    expect(contributions.getConsolidated).toHaveBeenCalledTimes(2);
  });

  it('says a change was saved once the user edited the sheet', async () => {
    await render();

    (
      fixture.debugElement.query(By.directive(ConsolidatedGrid))
        .componentInstance as ConsolidatedGrid
    ).edited.emit();
    await stable();

    expect(text()).toMatch(/guardad/i);
  });

  it('downloads the whole ledger as an Excel file', async () => {
    await render();

    button(fixture, 'Descargar Excel').click();
    await vi.waitFor(() => expect(exporter.export).toHaveBeenCalled());

    expect(exporter.export).toHaveBeenCalledWith(
      expect.objectContaining({
        natilleraYear: 2026,
        natilleraActive: true,
        minimumMonthlyContribution: 50000,
      }),
    );
  });

  it('tells when the ledger could not be downloaded', async () => {
    exporter.export.mockRejectedValueOnce(new Error('disk full'));
    await render();

    button(fixture, 'Descargar Excel').click();
    await vi.waitFor(() => expect(reporter.error).toHaveBeenCalled());
    await stable();

    expect(text()).not.toContain('Generando Excel…');
  });

  it('asks before leaving while a change is being saved', async () => {
    contributions.record.mockReturnValueOnce(NEVER);
    await render();
    const idle = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(idle);
    expect(idle.defaultPrevented).toBe(false);

    sheet().save('c2', 1, 20000);
    const saving = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(saving);

    expect(saving.defaultPrevented).toBe(true);
  });
});
