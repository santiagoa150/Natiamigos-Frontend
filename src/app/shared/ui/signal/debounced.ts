import { Signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';

/**
 * Returns a signal that follows `source` once it stops changing for `ms` milliseconds, e.g. to search
 * when the user pauses typing instead of on every key. Must be called in an injection context.
 */
export function debounced<T>(source: Signal<T>, ms: number): Signal<T> {
  return toSignal(toObservable(source).pipe(debounceTime(ms), distinctUntilChanged()), {
    initialValue: source(),
  });
}
