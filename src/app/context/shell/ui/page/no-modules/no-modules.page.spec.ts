import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { textOf } from '../../../../../../testing/fakes';
import { NoModulesPage } from './no-modules.page';

describe('NoModulesPage', () => {
  it('tells the user no module is enabled', async () => {
    const fixture = TestBed.createComponent(NoModulesPage);
    await fixture.whenStable();

    expect(textOf(fixture)).not.toBe('');
  });
});
