import { Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable, catchError, map, of } from 'rxjs';

export interface Loadable<T> {
  status: 'loading' | 'ready' | 'error';
  value: T;
}

// toSignal() rethrows a failed request every time the signal is read, which takes the whole
// page down with it. This keeps the initial value and exposes the failure as a status instead.
// Must be called in an injection context, like toSignal().
export function toLoadable<T>(source: Observable<T>, initial: T): Signal<Loadable<T>> {
  return toSignal(
    source.pipe(
      map((value): Loadable<T> => ({ status: 'ready', value })),
      catchError((error: unknown) => {
        console.error(error);
        return of<Loadable<T>>({ status: 'error', value: initial });
      })
    ),
    { initialValue: { status: 'loading', value: initial } as Loadable<T> }
  );
}
