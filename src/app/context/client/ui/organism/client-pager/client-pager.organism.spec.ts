import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Client, ClientPage } from '../../../domain/client';
import { ClientPager } from './client-pager.organism';

const clients = (count: number): Client[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `c${index}`,
    name: `C${index}`,
    phone: null,
  }));

async function render(page: ClientPage, loading = false) {
  const fixture = TestBed.createComponent(ClientPager);
  fixture.componentRef.setInput('page', page);
  fixture.componentRef.setInput('loading', loading);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    previous: element.querySelector<HTMLButtonElement>('[aria-label="Página anterior"]'),
    next: element.querySelector<HTMLButtonElement>('[aria-label="Página siguiente"]'),
    text: () => element.textContent?.replace(/\s+/g, ' ') ?? '',
  };
}

describe('ClientPager', () => {
  it('says which clients are shown, without buttons for a single page', async () => {
    const { previous, text } = await render({ items: clients(5), total: 5, page: 1, pageSize: 20 });

    expect(text()).toContain('1–5 de 5');
    expect(previous).toBeNull();
  });

  it('says nothing about an empty page', async () => {
    const { text } = await render({ items: [], total: 0, page: 1, pageSize: 20 });

    expect(text().trim()).toBe('');
  });

  it('moves between pages, only where there are more', async () => {
    const { fixture, previous, next, text } = await render({
      items: clients(20),
      total: 45,
      page: 2,
      pageSize: 20,
    });
    const moves: string[] = [];
    fixture.componentInstance.previous.subscribe(() => moves.push('previous'));
    fixture.componentInstance.next.subscribe(() => moves.push('next'));

    previous!.click();
    next!.click();

    expect(text()).toContain('21–40 de 45');
    expect(text()).toContain('Página 2 de 3');
    expect(moves).toEqual(['previous', 'next']);
  });

  it('disables the buttons at the edges and while loading', async () => {
    const first = await render({ items: clients(20), total: 45, page: 1, pageSize: 20 });
    expect(first.previous!.disabled).toBe(true);
    expect(first.next!.disabled).toBe(false);

    const last = await render({ items: clients(5), total: 45, page: 3, pageSize: 20 });
    expect(last.next!.disabled).toBe(true);

    const loading = await render({ items: clients(20), total: 45, page: 2, pageSize: 20 }, true);
    expect(loading.previous!.disabled).toBe(true);
    expect(loading.next!.disabled).toBe(true);
  });
});
