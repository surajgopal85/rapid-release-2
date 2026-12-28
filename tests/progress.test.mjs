import test from 'node:test';
import assert from 'node:assert/strict';
import { weeklyReview, orderedWeights, rangeWeights, activityWeek } from '../lib/progress.ts';
test('weekly summary uses logged observations and excludes future values', () => {
  const now = new Date(2026, 10, 28, 12);
  const iso = (day) => new Date(2026, 10, day, 10).toISOString();
  const weights = [
    { id: 2, weightLb: 197, loggedAt: iso(27) },
    { id: 1, weightLb: 200, loggedAt: iso(22) },
    { id: 3, weightLb: 500, loggedAt: iso(29) },
  ];
  const r = weeklyReview(
    weights,
    [{ takenAt: iso(27) }],
    [{ day: '2026-11-27', appetite: null, energy: null, symptoms: ['Nausea', 'Nausea'] }],
    now,
  );
  assert.equal(r.weightChange, -3);
  assert.equal(r.weightCount, 2);
  assert.equal(r.doseCount, 1);
  assert.deepEqual(r.symptoms, [['Nausea', 1]]);
  assert.equal(weeklyReview([], [], [], now).weightChange, null);
  assert.deepEqual(orderedWeights([{ id: 1, weightLb: -1, loggedAt: iso(22) }]), []);
});

test('seven local days include midnight, omit future entries and preserve all history', () => {
  const now = new Date(2026, 0, 4, 13);
  const weights = Array.from({ length: 100 }, (_, id) => ({
    id,
    weightLb: 170,
    loggedAt: new Date(2026, 0, 5 - id).toISOString(),
  }));
  assert.equal(rangeWeights(weights, now, 7).length, 7);
  assert.equal(rangeWeights(weights, now, 0).length, 99);
  const week = activityWeek(
    weights,
    [{ takenAt: weights[1].loggedAt }],
    [{ day: '2025-12-29' }],
    now,
  );
  assert.equal(week[0].check, true);
  assert.equal(week[6].dose, true);
  assert.equal(week[6].weight, true);
});
