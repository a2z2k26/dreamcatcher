import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDecisionStore } from './decision-store';
import { emptyNotes } from '@/lib/decisions';

const storage = new Map<string, string>();
beforeEach(() => {
  storage.clear();
  useDecisionStore.setState({ records: {}, ready: false, error: null });
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('decision persistence', () => {
  it('round-trips briefs without modifying other explorations', () => {
    const store = useDecisionStore.getState();
    store.hydrate();
    expect(store.update('a', { ...emptyNotes(), objective: 'Launch' })).toBe(true);
    expect(store.update('b', emptyNotes())).toBe(true);
    useDecisionStore.setState({ records: {}, ready: false });
    store.hydrate();
    expect(useDecisionStore.getState().records.a.objective).toBe('Launch');
    expect(Object.keys(useDecisionStore.getState().records)).toEqual(['a', 'b']);
  });
  it('refuses to overwrite corrupted storage', () => {
    storage.set('dreamcatcher-decisions-v1', '{broken');
    const store = useDecisionStore.getState();
    store.hydrate();
    expect(store.update('a', emptyNotes())).toBe(false);
    expect(useDecisionStore.getState().error).toContain('not been overwritten');
    expect(storage.get('dreamcatcher-decisions-v1')).toBe('{broken');
  });
  it('does not claim a save when storage is full', () => {
    const store = useDecisionStore.getState();
    store.hydrate();
    vi.stubGlobal('localStorage', { setItem: () => { throw new Error('QuotaExceededError'); } });
    expect(store.update('a', emptyNotes())).toBe(false);
    expect(useDecisionStore.getState().records).toEqual({});
    expect(useDecisionStore.getState().error).toContain('Could not save');
  });
});
