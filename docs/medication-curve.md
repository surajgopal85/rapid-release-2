# Medication curve — educational reference, not patient-level prediction

Status: engineering candidate; independent clinical/pharmacometrics review and release-policy review pending.

## Sources
- Overgaard et al. (2018), Semaglutide s.c. Once-Weekly in Type 2 Diabetes: A Population Pharmacokinetic Analysis. https://doi.org/10.1007/s13300-018-0458-5 — one-compartment model, fixed ka 0.0286/h, reference CL/F 0.0478 L/h and V/F 12.2 L.
- Schneck et al. (2024), Population pharmacokinetics of the GIP/GLP receptor agonist tirzepatide. https://doi.org/10.1002/psp4.13099 — two-compartment model, table 3 ka 0.0373/h, CL 0.0329 L/h/70kg, Q 0.126 L/h/70kg, Vc 2.47 L/70kg, Vp 3.98 L/70kg.
- US prescribing information: https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f5e548d0-cc79-4c34-a3f5-e20a5b8b6564 (Wegovy injection); https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=487cd7e7-434c-4925-99fa-aa80b1cc776b (Zepbound); https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d2d7da5d-ad07-4228-955f-cf7e355c8cc0 (Mounjaro).
- Apple App Review Guidelines 1.4.1 and 1.4.2: https://developer.apple.com/app-store/review/guidelines/

## Method
Analytical impulse responses of the published compartment structures using fixed reference rates. For tirzepatide the raw reference parameters are used without individual covariate adjustments; absolute bioavailability/volume factors cancel in the normalization. Sum 12 equal, arbitrary weekly inputs at hourly steps across a nominal week, then divide by the reference maximum. This is an illustrative near-periodic steady-state example, not a validated individual concentration estimate. No user dose, log, weight, date, schedule or lab result enters the model. No actual or predicted patient levels or dosing suggestions.

## Numerical checks
Reference peak at 51 h (semaglutide) and 25 h (tirzepatide); endpoints differ by less than .001 on the normalized scale. Values finite, nonnegative and bounded. Single-input peak using the fixed semaglutide reference rates is roughly 79 h, slightly later than the label's general 1–3 day range; the raw tirzepatide reference terminal half-life is about 6.3 days, not the study's T2D population mean of 5.4 days. These discrepancies illustrate why reference parameters cannot be represented as individual or universal predictions. Do not tune them to headline labels without justification. These are math/regression checks, not clinical validation.

## Release gate
Obtain independent review of assumptions, formulation scope, numerical implementation and UI interpretation; verify against published curves/data and applicable medical software/App Store requirements. If review is not complete, hide this card before production submission or use a non-modeled medication log/timeline. Do not add personalized estimates without separate validation and regulatory assessment. Oral, compounded, unknown and mismatched brand/form combinations have no curve. Tracking remains available.

Run Node 22.18+ `node --experimental-strip-types --test tests/curve.test.mjs`, typecheck, lint and device smoke tests. 
