import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { describe, expect, it } from 'vitest';
import { aNatillera } from '../../../../../../testing/fakes';
import { InMemoryNatilleraRepository } from '../../../../../../testing/repositories';
import { Natillera } from '../../../domain/natillera';
import { NatilleraRepository } from '../../../domain/natillera.repository';
import { noActiveNatilleraGuard } from './no-active-natillera.guard';

async function run(natilleras: Natillera[]) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: NatilleraRepository, useValue: new InMemoryNatilleraRepository(natilleras) },
    ],
  });
  const result = (await TestBed.runInInjectionContext(() =>
    noActiveNatilleraGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  )) as boolean | UrlTree;
  return result === true ? true : TestBed.inject(Router).serializeUrl(result as UrlTree);
}

describe('noActiveNatilleraGuard', () => {
  it('lets the user start a natillera while none is active', async () => {
    expect(await run([aNatillera({ status: 'FINISHED' })])).toBe(true);
  });

  it('sends the user to the active natillera', async () => {
    expect(await run([aNatillera()])).toBe('/natillera');
  });
});
