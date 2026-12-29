import {getDb} from './db';
import {fresh,validateFood,type FoodState} from '../lib/nourish';

export async function loadFood() {
  const row=await (await getDb()).getFirstAsync<{data:string}>('SELECT data FROM nourish WHERE id=1');
  return row ? validateFood(JSON.parse(row.data)) : fresh();
}
export async function saveFood(value:FoodState) {
  await (await getDb()).runAsync('INSERT OR REPLACE INTO nourish(id,data) VALUES(1,?)',
    [JSON.stringify(validateFood(value))]);
}
