// Editing a logged result: Rx/Scaled correction plus its knock-on effects on PR
// badges and leaderboard opt-in.

jest.mock('@react-native-async-storage/async-storage', () => {
  let store: Record<string, string> = {};
  return {
    __esModule: true,
    default: {
      getItem: async (k: string) => (k in store ? store[k] : null),
      setItem: async (k: string, v: string) => { store[k] = v; },
      removeItem: async (k: string) => { delete store[k]; },
      __reset: () => { store = {}; },
    },
  };
});
jest.mock('../../lib/supabase', () => ({
  __esModule: true,
  supabase: { auth: { getSession: async () => ({ data: { session: { user: { id: 'u' } } } }) } },
}));
const mockPush = jest.fn();
jest.mock('../../lib/sync', () => ({
  requestSync: jest.fn(),
  pushResultNow: (r: any) => mockPush(r),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { KEYS, writeJSONFor } from '../../lib/localStore';
import { getPRForWod, getResults, updateResult, WorkoutResult } from '../workoutStorage';

const OLD = '2026-01-01T00:00:00.000Z';
function res(id: string, day: number, over: Partial<WorkoutResult>): WorkoutResult {
  return {
    id, wodId: 'fran', date: `2026-06-0${day}T16:00:00.000Z`, notes: '',
    completed: true, rx: true, isPR: false, updatedAt: OLD, ...over,
  };
}
const seed = (...r: WorkoutResult[]) => writeJSONFor(KEYS.results, 'u', r);
const get = async (id: string) => (await getResults()).find((r) => r.id === id)!;

beforeEach(() => {
  (AsyncStorage as any).__reset();
  mockPush.mockClear();
});

test('Rx -> Scaled drops the PR badge and leaderboard opt-in, and pushes', async () => {
  await seed(
    res('a', 1, { timeSeconds: 300 }),
    res('b', 2, { timeSeconds: 200, isPR: true, isPublic: true }),
  );
  expect(await updateResult('b', { rx: false })).toBe(true);
  const b = await get('b');
  expect(b).toMatchObject({ rx: false, isPR: false, isPublic: false, timeSeconds: 200 });
  expect(b.updatedAt! > OLD).toBe(true);
  expect(mockPush.mock.calls.map(([r]) => r.id)).toEqual(['b']);
  expect((await getPRForWod('fran'))!.id).toBe('a');
});

test('un-Rxing a result restores the PR it was hiding', async () => {
  await seed(
    res('a', 1, { timeSeconds: 300 }),
    res('b', 2, { timeSeconds: 200, isPR: true }),
    res('c', 3, { timeSeconds: 250 }),
  );
  await updateResult('b', { rx: false });
  expect((await get('c')).isPR).toBe(true);
  expect(mockPush.mock.calls.map(([r]) => r.id).sort()).toEqual(['b', 'c']);
});

test('switching back to Rx does not re-publish', async () => {
  await seed(res('a', 1, { timeSeconds: 300, isPublic: true }));
  await updateResult('a', { rx: false });
  await updateResult('a', { rx: true });
  expect(await get('a')).toMatchObject({ rx: true, isPublic: false });
});

test('unrelated badges, and badges on a notes-only edit, are left alone', async () => {
  // Both badges were earned against a since-deleted result.
  await seed(
    res('a', 1, { timeSeconds: 300, isPR: true }),
    res('g', 1, { wodId: 'grace', timeSeconds: 100, isPR: true }),
  );
  await updateResult('a', { notes: 'hi' });
  expect(await get('a')).toMatchObject({ notes: 'hi', isPR: true });
  expect(await get('g')).toMatchObject({ isPR: true, updatedAt: OLD });
});

test('AMRAP score edits recompute PRs', async () => {
  await seed(res('a', 1, { rounds: 10, reps: 5 }), res('b', 2, { rounds: 10, reps: 3 }));
  await updateResult('b', { reps: 6 });
  expect((await get('b')).isPR).toBe(true);
});

test('returns false for a missing result', async () => {
  expect(await updateResult('nope', { rx: false })).toBe(false);
  expect(mockPush).not.toHaveBeenCalled();
});
