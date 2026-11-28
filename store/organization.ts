import { getDb } from './db';
import { INVENTORY_UNITS,normalizeHidden,type InventoryItem,type InventoryUnit,type Section } from '../lib/organization';
export async function loadInventory():Promise<InventoryItem[]>{
  return (await getDb()).getAllAsync<InventoryItem>('SELECT * FROM inventory ORDER BY updatedAt DESC,id DESC');
}
export async function saveInventory(item:{id?:number;name:string;quantity:number;unit:InventoryUnit}){
  const name=item.name.trim();
  if(!name||name.length>80||!Number.isSafeInteger(item.quantity)||item.quantity<0||item.quantity>100000||!INVENTORY_UNITS.includes(item.unit))throw new Error('Invalid inventory entry');
  const db=await getDb(),now=new Date().toISOString();
  if(item.id===undefined)await db.runAsync('INSERT INTO inventory (name,quantity,unit,updatedAt) VALUES (?,?,?,?)',[name,item.quantity,item.unit,now]);
  else {
    const result=await db.runAsync('UPDATE inventory SET name=?,quantity=?,unit=?,updatedAt=? WHERE id=?',[name,item.quantity,item.unit,now,item.id]);
    if(result.changes!==1)throw new Error('Inventory item not found');
  }
}
export async function deleteInventory(id:number){
  const result=await (await getDb()).runAsync('DELETE FROM inventory WHERE id=?',[id]);
  if(result.changes!==1)throw new Error('Inventory item not found');
}
export async function loadHiddenSections():Promise<Section[]>{
  const row=await (await getDb()).getFirstAsync<{hidden:string}>('SELECT hidden FROM dashboard_preferences WHERE id=1');
  return row?normalizeHidden(JSON.parse(row.hidden)):[];
}
export async function saveHiddenSections(hidden:Section[]){
  await (await getDb()).runAsync('INSERT OR REPLACE INTO dashboard_preferences (id,hidden) VALUES (1,?)',[JSON.stringify(normalizeHidden(hidden))]);
}
