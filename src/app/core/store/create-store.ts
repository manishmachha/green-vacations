import { Signal, computed, signal } from '@angular/core';

/**
 * Minimal NgRx-style store built on signals.
 *
 * - state lives in one immutable signal,
 * - actions describe what happened,
 * - a pure reducer computes the next state,
 * - selectors are `computed` signals derived from state.
 *
 * Asynchronous work ("effects") stays in the owning service, which dispatches the
 * resulting actions. This avoids pulling in a state library for a few global concerns.
 */
export interface Action {
  type: string;
}

export interface Store<S, A extends Action> {
  readonly state: Signal<S>;
  dispatch(action: A): void;
  select<R>(selector: (state: S) => R): Signal<R>;
}

export function createStore<S, A extends Action>(initialState: S, reducer: (state: S, action: A) => S): Store<S, A> {
  const state = signal(initialState);
  return {
    state: state.asReadonly(),
    dispatch: (action) => state.update((current) => reducer(current, action)),
    select: (selector) => computed(() => selector(state())),
  };
}
