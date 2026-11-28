export const INVENTORY_UNITS = ['Pens','Vials','Tablets','Packages','Other'] as const;
export type InventoryUnit = typeof INVENTORY_UNITS[number];
export type InventoryItem = {id:number;name:string;quantity:number;unit:InventoryUnit;updatedAt:string};
export const DASHBOARD_SECTIONS = [
  ['weight','Weight journal'],['checkin','Daily check-in'],['review','Weekly review'],
  ['inventory','Medication inventory'],['reminder','Journal reminders'],
] as const;
export type Section = typeof DASHBOARD_SECTIONS[number][0];
export function parseQuantity(input:string):number|null {
  const text=input.trim();
  if(!/^\d+$/.test(text))return null;
  const n=Number(text);
  return Number.isSafeInteger(n)&&n>=0&&n<=100000?n:null;
}
export function normalizeHidden(input:unknown):Section[] {
  if(!Array.isArray(input))return [];
  return DASHBOARD_SECTIONS.map(([id])=>id).filter(id=>input.includes(id));
}
