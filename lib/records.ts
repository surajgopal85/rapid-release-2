export const MEDICATIONS = ['Semaglutide', 'Tirzepatide', 'Other'];
export const FORMS = ['Weekly shot', 'Daily pill', 'Compounded vial'];
export const BRANDS = ['Ozempic', 'Wegovy', 'Mounjaro', 'Zepbound', 'Compounded', 'Telehealth', 'Other'];
const ingredients = new Map([
  ['Ozempic', 'Semaglutide'], ['Wegovy', 'Semaglutide'],
  ['Mounjaro', 'Tirzepatide'], ['Zepbound', 'Tirzepatide'],
]);

export function brandsFor(medication: string) {
  return BRANDS.filter(brand => !ingredients.has(brand) || ingredients.get(brand) === medication);
}

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const GOALS = ['Lose weight', 'Maintain weight', 'Just track my doses'];

export function localDateTime(iso: string): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

// Interpret the explicitly labeled local clock time; reject invalid dates and future records.
export function parseLocalDateTime(input: string, now = Date.now()): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(input.trim());
  if (!m) return null;
  const [, y, mo, day, h, min] = m.map(Number);
  if (y < 1900 || y > 9999) return null;
  const date = new Date(y, mo-1, day, h, min);
  if (!Number.isFinite(date.getTime()) || date.getTime() > now ||
    date.getFullYear() !== y || date.getMonth() !== mo-1 || date.getDate() !== day ||
    date.getHours() !== h || date.getMinutes() !== min) return null;
  return date.toISOString();
}

export function assertRecordedTime(iso: string) {
  const time = Date.parse(iso);
  if (!Number.isFinite(time) || time > Date.now() || new Date(time).toISOString() !== iso) {
    throw new Error('Invalid record timestamp');
  }
}

export type MedicationIdentity = { medication: string | null; form: string | null; brand: string | null };
// Existing backups may contain mismatches. Keep them readable and guard new writes.
export function assertBrand({ medication, brand }: MedicationIdentity) {
  if (medication && brand && !brandsFor(medication).includes(brand)) {
    throw new Error('Medication and brand do not match');
  }
}
export function assertIdentity(identity: MedicationIdentity) {
  const { medication, form, brand } = identity;
  if (medication === null && form === null && brand === null) return;
  if (!medication || !form || !brand ||
      !MEDICATIONS.includes(medication) || !FORMS.includes(form) || !BRANDS.includes(brand)) {
    throw new Error('Invalid medication identity');
  }
}
export function csvCell(value: string | number | null | undefined): string {
  let str = value == null ? '' : String(value);
  // Neutralize spreadsheet formula interpretation of text fields.
  if (typeof value === 'string' && /^[\s]*[=+@-]|^[\t\r\n]/.test(str)) str = "'" + str;
  return '"' + str.replace(/"/g, '""') + '"';
}
export function csvRows(rows: (string | number | null | undefined)[][]): string {
  return rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
