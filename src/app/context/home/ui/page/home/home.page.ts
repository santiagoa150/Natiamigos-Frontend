import { Component, computed, inject } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { AuthStore } from '../../../../auth/app/auth.store';

interface Step {
  readonly icon: string;
  readonly title: string;
  readonly text: string;
}

/**
 * HomePage welcomes the user and explains, step by step, how a natillera works.
 */
@Component({
  selector: 'app-home-page',
  imports: [Icon],
  templateUrl: './home.page.html',
})
export class HomePage {
  private readonly auth = inject(AuthStore);

  protected readonly name = computed(() => {
    const local = this.auth.user()?.email.split('@')[0] ?? '';
    const first = local.split(/[._-]/)[0];
    return first ? first.charAt(0).toUpperCase() + first.slice(1) : '';
  });

  protected readonly steps: readonly Step[] = [
    {
      icon: 'users',
      title: $localize`:@@home.steps.group.title:Se forma el grupo`,
      text: $localize`:@@home.steps.group.text:Un grupo de personas de confianza acuerda ahorrar junto durante un periodo, normalmente un año.`,
    },
    {
      icon: 'coins',
      title: $localize`:@@home.steps.contribute.title:Cada quien aporta`,
      text: $localize`:@@home.steps.contribute.text:Cada socio paga una cuota fija en las fechas acordadas: semanal, quincenal o mensual.`,
    },
    {
      icon: 'trending-up',
      title: $localize`:@@home.steps.grow.title:El fondo crece`,
      text: $localize`:@@home.steps.grow.text:El dinero reunido genera ganancias, por ejemplo con préstamos a los socios que pagan intereses.`,
    },
    {
      icon: 'calendar',
      title: $localize`:@@home.steps.close.title:Se reparte al cierre`,
      text: $localize`:@@home.steps.close.text:Al final del periodo cada socio recibe lo que aportó más su parte de las ganancias.`,
    },
  ];

  protected readonly tips: readonly string[] = [
    $localize`:@@home.tips.quota:Elige una cuota que puedas pagar sin falta durante todo el periodo.`,
    $localize`:@@home.tips.rules:Lee el reglamento de tu natillera: fechas, multas y reglas de los préstamos.`,
    $localize`:@@home.tips.track:Revisa tus aportes con frecuencia; si algo no cuadra, avísale a la administración.`,
  ];
}
