import { TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aStatement, button, textOf } from '../../../../../../testing/fakes';
import { failWith } from '../../../../../../testing/repositories';
import { ClientStatement } from '../../../domain/client-statement';
import { ContributionRepository } from '../../../domain/contribution.repository';
import { MyContributionsPage } from './my-contributions.page';

describe('MyContributionsPage', () => {
  const repository = { getOwnStatement: vi.fn<() => Observable<ClientStatement>>() };

  beforeEach(() => {
    vi.clearAllMocks();
    repository.getOwnStatement.mockReturnValue(of(aStatement()));
    TestBed.configureTestingModule({
      providers: [{ provide: ContributionRepository, useValue: repository }],
    });
  });

  async function render() {
    const fixture = TestBed.createComponent(MyContributionsPage);
    await fixture.whenStable();
    return fixture;
  }

  it('greets the client and shows what it contributed to the active natillera', async () => {
    const fixture = await render();

    expect(textOf(fixture)).toContain('Hola, Ana');
    expect(textOf(fixture)).toContain('Natillera 2026');
    expect(textOf(fixture)).toContain('Total ahorrado');
  });

  it.each([
    ['USER_WITHOUT_CLIENT', 'Aún no vemos tus aportes'],
    ['NO_ACTIVE_NATILLERA', 'No hay una natillera en curso'],
    ['CLIENT_NOT_IN_NATILLERA', 'No participas en la natillera actual'],
  ])('says why there is nothing to show (%s)', async (code, message) => {
    repository.getOwnStatement.mockReturnValue(failWith(404, { code }));

    const fixture = await render();

    expect(textOf(fixture)).toContain(message);
  });

  it('offers to try again on other errors', async () => {
    repository.getOwnStatement.mockReturnValueOnce(failWith(500));
    const fixture = await render();
    expect(textOf(fixture)).not.toContain('Hola');

    button(fixture, 'Reintentar').click();
    await fixture.whenStable();

    expect(textOf(fixture)).toContain('Hola, Ana');
  });
});
