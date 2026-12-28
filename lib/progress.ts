export type WeightPoint = { id: number; weightLb: number; loggedAt: string };
type DosePoint = { takenAt: string };
type CheckPoint = {
  day: string;
  appetite: number | null;
  energy: number | null;
  symptoms: string[];
};

export function orderedWeights(weights: WeightPoint[]) {
  return weights
    .filter(
      (w) =>
        Number.isFinite(w.weightLb) && w.weightLb > 0 && Number.isFinite(Date.parse(w.loggedAt)),
    )
    .slice()
    .sort((a, b) => Date.parse(a.loggedAt) - Date.parse(b.loggedAt) || a.id - b.id);
}
export function weeklyReview(
  weights: WeightPoint[],
  doses: DosePoint[],
  checkins: CheckPoint[],
  now = new Date(),
) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  const day = (d: Date) =>
    [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0'),
    ].join('-');
  const inWindow = (iso: string) =>
    Date.parse(iso) >= start.getTime() && Date.parse(iso) <= now.getTime();
  const w = orderedWeights(weights).filter((p) => inWindow(p.loggedAt));
  const c = checkins.filter((p) => p.day >= day(start) && p.day <= day(now));
  const counts: Record<string, number> = {};
  for (const entry of c)
    for (const symptom of new Set(entry.symptoms)) counts[symptom] = (counts[symptom] ?? 0) + 1;
  return {
    from: day(start),
    to: day(now),
    doseCount: doses.filter((p) => inWindow(p.takenAt)).length,
    weightCount: w.length,
    weightChange: w.length >= 2 ? w[w.length - 1].weightLb - w[0].weightLb : null,
    checkinCount: c.length,
    symptoms: Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
  };
}

export function rangeStart(now: Date, days: number) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  return start;
}

export function rangeWeights(weights: WeightPoint[], now: Date, days: number) {
  const start = days ? rangeStart(now, days).getTime() : -Infinity;
  return orderedWeights(weights).filter(
    (p) => Date.parse(p.loggedAt) >= start && Date.parse(p.loggedAt) <= now.getTime(),
  );
}

export function activityWeek(
  weights: WeightPoint[],
  doses: DosePoint[],
  checks: { day: string }[],
  now = new Date(),
) {
  const key = (d: Date) =>
    [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0'),
    ].join('-');
  const dates = (times: string[]) =>
    new Set(times.filter((t) => Date.parse(t) <= now.getTime()).map((t) => key(new Date(t))));
  const weigh = dates(weights.map((w) => w.loggedAt)),
    dose = dates(doses.map((d) => d.takenAt)),
    check = new Set(checks.map((c) => c.day));
  return Array.from({ length: 7 }, (_, i) => {
    const date = rangeStart(now, 7 - i),
      day = key(date);
    return { date, day, weight: weigh.has(day), dose: dose.has(day), check: check.has(day) };
  });
}
