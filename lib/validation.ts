// These are record-format checks, not medical dose recommendations.
export function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

export function parsePositiveDecimal(input: string): number | null {
  const value = input.trim();
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return null;
  const number = Number(value);
  return isPositiveFinite(number) ? number : null;
}

// Reject likely concatenated inputs. Existing records remain readable and editable.
export function validWeight(value:number) {
  return isPositiveFinite(value) && value <= 2000;
}
export function parseWeight(input:string) {
  const n=parsePositiveDecimal(input);
  return n!==null && validWeight(n) ? n : null;
}
