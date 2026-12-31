import type { Profile } from '../store/profile';
import type { Dose } from '../store/doses';
import type { CheckIn } from '../store/checkins';

// Stable names are persisted in the journal. Preparation times assume cooked staples.
const menu: [string, string, number, boolean][] = [
  ['Blueberry yogurt','Greek yogurt,blueberries,oats',3,true],
  ['Peach cottage bowl','cottage cheese,peach',3,true],
  ['Banana porridge','oats,banana,milk',8,true],
  ['Apple cinnamon oats','oats,apple,cinnamon',8,false],
  ['Pear & chia cup','Greek yogurt,pear,chia seeds',4,false],
  ['Berries & banana','blueberries,banana,soy milk',4,true],
  ['Peach smoothie','peach,Greek yogurt,milk',4,true],
  ['Avocado egg toast','wheat toast,boiled egg,avocado',5,false],
  ['Cucumber toast','wheat toast,cottage cheese,cucumber',4,true],
  ['Banana toast','wheat toast,banana,peanut butter',4,false],
  ['Spinach scramble','egg,spinach',8,true],
  ['Herbed eggs','egg,chives,rice',10,true],
  ['Sweet potato hash','sweet potato,egg,spinach',15,false],
  ['Warm rice pudding','rice,milk,cinnamon',6,true],
  ['Mango oat cup','mango,oats,soy milk',5,false],
  ['Soft tofu rice','tofu,rice',5,true],
  ['Carrot rice soup','carrot,rice,chicken',15,true],
  ['Chicken & potato','chicken,potato,chives',12,true],
  ['Lemon chicken bowl','chicken,quinoa,cucumber,lemon',10,false],
  ['Chicken pita','chicken,wheat pita,cucumber,Greek yogurt',6,false],
  ['Turkey rice cup','turkey,rice,carrot',6,true],
  ['Turkey avocado toast','turkey,wheat toast,avocado',5,false],
  ['Turkey & bean bowl','turkey,black beans,rice',8,false],
  ['Salmon rice bowl','salmon,rice,avocado,cucumber',8,false],
  ['Salmon & greens','salmon,spinach,potato',12,false],
  ['Cod & rice','cod,rice,zucchini',10,true],
  ['Cod & potatoes','cod,potato,carrot',12,true],
  ['Tuna cucumber cup','tuna,cucumber,Greek yogurt',4,true],
  ['Tuna bean salad','tuna,white beans,lemon',5,false],
  ['Lentil carrot soup','lentils,carrot,cumin',15,false],
  ['Spinach dal','lentils,spinach,rice,turmeric',15,false],
  ['Chickpea quinoa salad','chickpeas,quinoa,cucumber,lemon',6,false],
  ['Chickpea mash','chickpeas,wheat toast,lemon',5,false],
  ['Black bean tacos','black beans,corn tortillas,avocado',8,false],
  ['Corn & bean bowl','corn,black beans,rice',7,false],
  ['White bean mash','white beans,potato,chives',10,false],
  ['Minted white beans','white beans,mint,cucumber',5,false],
  ['Tofu noodle bowl','tofu,rice noodles,carrot',10,true],
  ['Tofu scramble','tofu,turmeric,spinach',8,false],
  ['Ginger tofu soup','tofu,ginger,rice',8,true],
  ['Edamame rice bowl','edamame,rice,cucumber',6,false],
  ['Pea & potato soup','peas,potato,mint',15,false],
  ['Warm apple cup','apple,cinnamon,Greek yogurt',7,true],
  ['Pear & berries','pear,blueberries',3,true],
  ['Banana rice cup','banana,rice,cinnamon',5,true],
];
export const meals = menu.map(([name, items, minutes, small], id) =>
  ({ name, ingredients: items.split(','), minutes, small, id }));
export const ingredients = [...new Set(meals.flatMap(m => m.ingredients))].sort();
const milk = ['milk','Greek yogurt','cottage cheese'], egg = ['egg','boiled egg'];
const meat = ['chicken','turkey'], fish = ['cod','tuna','salmon'];
export const groups = {
  'Plant-based': [...meat,...fish,...milk,...egg], 'No meat': meat, 'No fish': fish,
  'No milk': milk, 'No egg': egg, 'No soy': ['tofu','soy milk','edamame'],
  'No wheat': ['wheat toast','wheat pita'], 'No peanut': ['peanut butter']
};
export type MealLog = {
  day:string; name:string; rating:'Good fit'|'Uncomfortable'|null; energy:'Lower'|'Same'|'Higher'|null;
};
export type FoodState = {
  avoid:string[]; favorites:string[]; basket:string[]; logs:MealLog[]; quick:boolean; ready:boolean;
};
export const fresh = ():FoodState => ({avoid:[], favorites:[], basket:[], logs:[], quick:false, ready:false});
export function validateFood(f:FoodState) {
  const valid = (s:string) => meals.some(m=>m.name===s);
  if (!f || typeof f.ready!=='boolean' || typeof f.quick!=='boolean' ||
      ![f.avoid,f.favorites,f.basket,f.logs].every(Array.isArray) ||
      !f.avoid.every(i=>ingredients.includes(i)) || !f.favorites.every(valid) || !f.basket.every(valid) ||
      f.logs.some(l=>!valid(l.name) || typeof l.day!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(l.day) ||
        new Date(l.day).toISOString().slice(0,10)!==l.day ||
        ![null,'Good fit','Uncomfortable'].includes(l.rating) || ![null,'Lower','Same','Higher'].includes(l.energy)) ||
      new Set(f.logs.map(l=>l.day+l.name)).size!==f.logs.length) throw Error('Invalid meal journal');
  return f;
}

// Compare calendar dates, never elapsed 24-hour blocks across daylight saving changes.
const ordinal = (day:string) => Date.parse(day+'T00:00:00Z')/86400000;
function local(iso:string) {
  const d = new Date(iso);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function cycle(profile:Profile,doses:Dose[],checks:CheckIn[],day:string) {
  if(profile.form!=='Weekly shot') return null;
  const history = doses.filter(d=>local(d.takenAt)<=day).sort((a,b)=>b.takenAt.localeCompare(a.takenAt));
  if(!history.length) return null;
  const gap = ordinal(day)-ordinal(local(history[0].takenAt));
  if(gap>6) return null;
  const samples:CheckIn[]=[];
  for(let i=0;i<history.length && i<9;i++) {
    const d=history[i];
    if(d.medication!==profile.medication || d.brand!==profile.brand ||
       d.form!==profile.form || d.doseMg!==profile.doseMg) {
      if(i===0) return null;
      break;
    }
    if(!i) continue;
    const start=ordinal(local(d.takenAt));
    const distance=ordinal(local(history[i-1].takenAt))-start;
    if(distance<6 || distance>8 || gap>=distance) break;
    const check=checks.find(c=>ordinal(c.day)===start+gap);
    if(check) samples.push(check);
  }
  const observed=samples.filter(c=>c.appetite!=null);
  return {day:gap+1,samples,observed:observed.length,low:observed.filter(c=>(c.appetite??5)<=2).length};
}
export function mealContext(today?:CheckIn,pattern?:ReturnType<typeof cycle>) {
  const light=today?.symptoms.includes('Nausea') || (today?.appetite!=null ? today.appetite<=2 :
    !!pattern && pattern.observed>=3 && pattern.low/pattern.observed>=.75);
  const easy=(today?.energy??5)<=2 || (today?.mood??5)<=2;
  const fromHistory = light && !today?.symptoms.includes('Nausea') && today?.appetite == null;
  const reason = fromHistory
    ? 'You often logged low appetite on this day of your shot week. Smaller plates get priority.'
    : light ? 'Your check-in puts smaller plates first.'
    : easy ? 'Your energy or mood check-in puts five-minute ideas first.'
    : '';
  return {light,easy,reason};
}
export function suggestions(f:FoodState,day:string,today?:CheckIn,pattern?:ReturnType<typeof cycle>) {
  if(!f.ready) return [];
  const {light,easy}=mealContext(today,pattern);
  const ratings = new Map<string,MealLog>();
  for(const l of f.logs) if(l.rating && (ratings.get(l.name)?.day??'')<l.day) ratings.set(l.name,l);
  const rank=(m:typeof meals[number]) =>
    (light && m.small?20:0)+(easy && m.minutes<=5?10:0)+
    (ratings.get(m.name)?.rating==='Good fit'?4:0)+(f.favorites.includes(m.name)?2:0)+
    ((ordinal(day)*13+m.id*17)%meals.length)/meals.length;
  return meals.filter(m=>!m.ingredients.some(i=>f.avoid.includes(i)) &&
    (!f.quick || m.minutes<=5) && ratings.get(m.name)?.rating!=='Uncomfortable')
    .sort((a,b)=>rank(b)-rank(a));
}
