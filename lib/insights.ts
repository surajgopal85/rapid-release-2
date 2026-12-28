import type { CheckIn } from '../store/checkins';
import type { WeightEntry } from '../store/weights';
export function insights(entries: CheckIn[], weights: WeightEntry[], now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  const day = (d: Date) =>
    [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0'),
    ].join('-');
  const week = entries.filter((e) => e.day >= day(start) && e.day <= day(now));
  const means = (['waterMl', 'proteinG', 'sleepHours', 'mood'] as const).map((key) => {
    const values = week.flatMap((e) => (e[key] == null ? [] : [e[key]]));
    return {
      key,
      count: values.length,
      mean: values.length
        ? Math.round((values.reduce((a, b) => a + b, 0) * 10) / values.length) / 10
        : null,
    };
  });
  start.setDate(start.getDate() - 23);
  const recent = weights
    .filter((w) => new Date(w.loggedAt) >= start && new Date(w.loggedAt) <= now)
    .map((w) => w.weightLb);
  return {
    means,
    range: recent.length >= 2 ? [Math.min(...recent), Math.max(...recent)] : null,
    count: recent.length,
  };
}
