import {
  Component,
  DOCUMENT,
  DestroyRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ErrorReporter } from '../../../../../shared/domain/error/error-reporter';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { NatilleraStore } from '../../../../natillera/app/natillera.store';
import { NATILLERA_MODULE } from '../../../../natillera/domain/natillera';
import { SystemModuleStore } from '../../../../system-module/app/system-module.store';
import { ContributionSheet } from '../../../app/contribution-sheet';
import { ConsolidatedExporter } from '../../../domain/consolidated-exporter';
import { MONTH_NAMES } from '../../month-names';
import { ConsolidatedGrid } from '../../organism/consolidated-grid/consolidated-grid.organism';
import { ConsolidatedSummary } from '../../organism/consolidated-summary/consolidated-summary.organism';
import { ConsolidatedToolbar } from '../../organism/consolidated-toolbar/consolidated-toolbar.organism';

/**
 * ConsolidatedPage is the ledger of the natillera chosen in the top bar: its summary, the search of
 * clients and the sheet where each contribution is typed ({@link ConsolidatedGrid}). It provides the
 * {@link ContributionSheet} they share, says why a change could not be saved, and downloads the
 * ledger as an Excel file. The page takes the whole width, so zooming the browser out shows more
 * months.
 */
@Component({
  selector: 'app-consolidated-page',
  imports: [Icon, RouterLink, ConsolidatedSummary, ConsolidatedToolbar, ConsolidatedGrid],
  providers: [ContributionSheet],
  templateUrl: './consolidated.page.html',
  host: { '(window:beforeunload)': 'warnIfSaving($event)' },
})
export class ConsolidatedPage {
  private readonly modules = inject(SystemModuleStore);
  private readonly exporter = inject(ConsolidatedExporter);
  private readonly reporter = inject(ErrorReporter);
  protected readonly natilleras = inject(NatilleraStore);
  protected readonly sheet = inject(ContributionSheet);

  /** Only roles with the NATILLERA module can see the natilleras, so they can choose one. */
  protected readonly canSeeNatilleras = computed(() => this.modules.isEnabled(NATILLERA_MODULE));
  protected readonly natillera = computed(() => this.natilleras.selected());
  /** Only the contributions of the active natillera can change. */
  protected readonly editable = computed(() => this.natillera()?.status === 'ACTIVE');

  protected readonly searchText = signal('');
  /** Whether the user changed something here, to say that it is saved. */
  protected readonly changed = signal(false);

  protected readonly downloading = signal(false);
  protected readonly downloadFailed = signal(false);

  /** Why the last change could not be saved. */
  protected readonly failureMessage = computed(() => {
    const failure = this.sheet.failure();
    if (!failure) {
      return null;
    }
    const name = failure.name;
    const month = MONTH_NAMES[failure.month - 1];
    switch (failure.statusCode) {
      case 409:
        return $localize`:@@consolidated.error.conflict:No pudimos guardar el abono de ${name}:NAME: en ${month}:MONTH:: la natillera ya no está activa o ${name}:NAME: ya no participa en ella. Recarga el consolidado.`;
      case 404:
        return $localize`:@@consolidated.error.notFound:No pudimos guardar el abono de ${name}:NAME: en ${month}:MONTH:: la natillera ya no existe. Recarga el consolidado.`;
      case 403:
        return $localize`:@@consolidated.error.forbidden:Tu rol no tiene permiso para registrar abonos.`;
      case 400:
        return $localize`:@@consolidated.error.invalid:No pudimos guardar el abono de ${name}:NAME: en ${month}:MONTH:: el valor no es válido.`;
      case 0:
      case 408:
        return $localize`:@@consolidated.error.network:No pudimos guardar el abono de ${name}:NAME: en ${month}:MONTH:. Revisa tu conexión y escríbelo de nuevo.`;
      default:
        return $localize`:@@consolidated.error.unknown:No pudimos guardar el abono de ${name}:NAME: en ${month}:MONTH:. Inténtalo de nuevo en unos minutos.`;
    }
  });

  constructor() {
    // The page's scrollbar always shows here, so the sheet does not jump sideways when a search
    // makes the page shorter than the window.
    const root = inject(DOCUMENT).documentElement;
    afterNextRender(() => root.style.setProperty('overflow-y', 'scroll'));
    inject(DestroyRef).onDestroy(() => root.style.removeProperty('overflow-y'));
    effect(() => {
      const natillera = this.natillera();
      if (natillera) {
        untracked(() => {
          this.changed.set(false);
          this.downloadFailed.set(false);
          this.sheet.open(natillera.id);
        });
      }
    });
  }

  protected retry(): void {
    this.sheet.reload();
  }

  protected retryNatilleras(): void {
    void this.natilleras.load(true);
  }

  /** Downloads the whole ledger, whatever the search, as an Excel file. */
  protected async download(): Promise<void> {
    const natillera = this.natillera();
    if (!natillera || this.downloading()) {
      return;
    }
    this.downloading.set(true);
    this.downloadFailed.set(false);
    try {
      await this.exporter.export({
        natilleraYear: natillera.year,
        natilleraActive: natillera.status === 'ACTIVE',
        minimumMonthlyContribution: natillera.minimumMonthlyContribution,
        rows: this.sheet.rows(),
        generatedAt: new Date(),
      });
    } catch (error) {
      this.reporter.error('ConsolidatedPage', 'The ledger could not be downloaded.', error);
      this.downloadFailed.set(true);
    } finally {
      this.downloading.set(false);
    }
  }

  /** Asks before leaving the page while a change is still being saved. */
  protected warnIfSaving(event: BeforeUnloadEvent): void {
    if (this.sheet.saving()) {
      event.preventDefault();
    }
  }
}
