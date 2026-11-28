import type { Profile } from '../store/profile';

// Literature-based educational reference only. Do not use to estimate an individual
// patient concentration, medication effectiveness, or decide when/how much to take.
export type ReferenceModel = 'semaglutide' | 'tirzepatide';

export function supportedModel(profile: Pick<Profile, 'form' | 'medication' | 'brand'>): ReferenceModel | null {
  if (profile.form !== 'Weekly shot') return null;
  if (profile.medication === 'Semaglutide' && ['Ozempic','Wegovy'].includes(profile.brand)) return 'semaglutide';
  if (profile.medication === 'Tirzepatide' && ['Mounjaro','Zepbound'].includes(profile.brand)) return 'tirzepatide';
  return null;
}

function semaglutide(t: number): number {
  // Reference subject, Overgaard et al. 2018, doi:10.1007/s13300-018-0458-5.
  const ka = 0.0286; // h^-1
  const ke = 0.0478 / 12.2; // (CL/F)/(V/F), h^-1
  return ka / (ka - ke) * (Math.exp(-ke * t) - Math.exp(-ka * t));
}

function tirzepatide(t: number): number {
  // Table 3 reference parameters, Schneck et al. 2024, doi:10.1002/psp4.13099.
  // Fixed reference rates; no individual weight or body-composition covariates.
  const ka = 0.0373;
  const k10 = 0.0329 / 2.47;
  const k12 = 0.126 / 2.47;
  const k21 = 0.126 / 3.98;
  const s = k10 + k12 + k21;
  const root = Math.sqrt(s * s - 4 * k10 * k21);
  const alpha = (s + root) / 2;
  const beta = (s - root) / 2;
  const a = (alpha - k21) / (alpha - beta);
  const b = 1 - a;
  return ka * (
    a * (Math.exp(-alpha * t) - Math.exp(-ka * t)) / (ka - alpha) +
    b * (Math.exp(-beta * t) - Math.exp(-ka * t)) / (ka - beta)
  );
}

export function referenceSeries(model: ReferenceModel) {
  const response = model === 'semaglutide' ? semaglutide : tirzepatide;
  // Illustrative repeated weekly administration of a fixed arbitrary input.
  // Twelve terms approximate a periodic steady-state reference, NOT a user's doses.
  const raw = Array.from({ length: 169 }, (_, hour) => {
    let level = 0;
    for (let week = 0; week < 12; week++) level += response(hour + week * 168);
    return { hour, level };
  });
  const max = Math.max(...raw.map(point => point.level));
  return raw.map(point => ({ hour: point.hour, relative: point.level / max }));
}
