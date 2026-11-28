import type { Profile } from '../store/profile';

export const HALF_LIFE_DAYS: Record<string, number> = {
  Semaglutide: 7,
  Tirzepatide: 5,
  Other: 7,
};

const KA = 1.0; // absorption rate per day — puts the peak around Day 2

type DoseLike = { doseMg: number; takenAt: string };

function contribution(doseMg: number, dtDays: number, ke: number): number {
  if (dtDays < 0) return 0;
  // One-compartment model: first-order absorption in, first-order elimination out.
  return doseMg * (KA / (KA - ke)) * (Math.exp(-ke * dtDays) - Math.exp(-KA * dtDays));
}

export function levelAt(doses: DoseLike[], halfLifeDays: number, when: Date): number {
  const ke = Math.LN2 / halfLifeDays;
  let sum = 0;
  for (const d of doses) {
    const dt = (when.getTime() - new Date(d.takenAt).getTime()) / 86400000;
    sum += contribution(d.doseMg, dt, ke);
  }
  return sum;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function scheduledDoses(profile: Profile, from: Date, to: Date): DoseLike[] {
  const out: DoseLike[] = [];
  const cur = new Date(from);
  cur.setHours(9, 0, 0, 0);
  while (cur <= to) {
    if (profile.form === 'Daily pill' || DAY_NAMES[cur.getDay()] === profile.scheduleDay) {
      out.push({ doseMg: profile.doseMg, takenAt: cur.toISOString() });
    }
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

export function levelSeries(doses: DoseLike[], profile: Profile) {
  const daysBack = 14;
  const daysAhead = 7;
  const now = new Date();
  const start = new Date(now.getTime() - daysBack * 86400000);
  const end = new Date(now.getTime() + daysAhead * 86400000);
  const half = HALF_LIFE_DAYS[profile.medication] ?? 7;
  const all = [...doses, ...scheduledDoses(profile, now, end)];
  const points: { t: number; level: number }[] = [];
  for (let ms = start.getTime(); ms <= end.getTime(); ms += 6 * 3600000) {
    points.push({
      t: (ms - start.getTime()) / 86400000,
      level: levelAt(all, half, new Date(ms)),
    });
  }
  const max = Math.max(...points.map((p) => p.level), 0.001);
  return { points, nowT: daysBack, max };
}