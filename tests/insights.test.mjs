import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insights } from '../lib/insights.ts';
test('weekly means count zero and skip missing or out-of-window values', () => {
  const now = new Date(2026, 11, 28, 12);
  const { means, range } = insights(
    [
      { day: '2026-12-22', waterMl: 0 },
      { day: '2026-12-28', waterMl: 800 },
      { day: '2026-12-21', waterMl: 900 },
      { day: '2026-12-27' },
    ],
    [1, 2, 31].map((n) => ({
      weightLb: 150 + n,
      loggedAt: new Date(2026, 11, 28 - n).toISOString(),
    })),
    now,
  );
  assert.deepEqual(means[0], { key: 'waterMl', mean: 400, count: 2 });
  assert.equal(means[1].mean, null);
  assert.deepEqual(range, [151, 152]);
});
