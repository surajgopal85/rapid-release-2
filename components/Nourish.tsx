import {useEffect,useRef,useState} from 'react';
import {Image,Modal,Pressable,ScrollView,Text,View} from 'react-native';
import {journal as j,pine} from './JournalDesign';
import {groups,cycle,mealContext,ingredients,meals,suggestions,type FoodState,type MealLog} from '../lib/nourish';
import {saveFood} from '../store/nourish';
import type {Profile} from '../store/profile';
import type {Dose} from '../store/doses';
import {localDay,type CheckIn} from '../store/checkins';

type Page='Ideas'|'My meals'|'Groceries'|'Filters';
type Props = {
  sample?:Date; request:number; consume:(n:number)=>void;
  profile:Profile; doses:Dose[]; checks:CheckIn[]; history:boolean;
  food:FoodState; update:(value:FoodState)=>void; checkIn:()=>void;
};
const toggle=(list:string[],v:string)=>list.includes(v)?list.filter(s=>s!==v):[...list,v];

export default function Nourish({request,consume,sample,profile,doses,checks,history,food:f,update,checkIn}:Props) {
  const [page,setPage]=useState<Page|null>(null);
  const [index,setIndex]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [onlySaved,setOnlySaved]=useState(false);
  const [expanded,setExpanded]=useState('');
  const [notice,setNotice]=useState('');
  const [limit,setLimit]=useState(10);
  const lock=useRef(false);
  useEffect(()=>{
    if(request){setPage(f.ready?'Ideas':'Filters');consume(0)}
  },[request,consume,f.ready]);
  const day=localDay(sample), today=checks.find(c=>c.day===day);
  const pattern=cycle(profile,doses,checks,day);
  const options=suggestions(f,day,today,pattern);
  const filtered=onlySaved?options.filter(m=>f.favorites.includes(m.name)):options;
  const current=filtered.length?filtered[index%filtered.length]:undefined;
  const choices=meals.filter(m=>f.basket.includes(m.name)&&!m.ingredients.some(i=>f.avoid.includes(i)));
  const groceries=[...new Set(choices.flatMap(m=>m.ingredients))].sort();

  function open(next:Page|null) {
    if(!lock.current){setPage(next);setError('');setNotice('');setExpanded('')}
  }
  async function save(patch:Partial<FoodState>,next?:Page,message='',focus='') {
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');setNotice('');
    const value={...f,...patch};
    try {
      if(!sample) await saveFood(value);
      update(value);
      if(next){setPage(next);setExpanded(focus)}
      if(!sample)setNotice(message);
    } catch {
      setError('Could not save. Please try again.');
    } finally {
      lock.current=false;setBusy(false);
    }
  }
  const button=(label:string,run:()=>void,active=false)=>(
    <Pressable key={label} disabled={busy} accessibilityRole="button"
      accessibilityState={{selected:active,disabled:busy}} onPress={run}
      style={({pressed})=>({backgroundColor:active?pine:'#EDF2E9',borderRadius:16,
        paddingHorizontal:13,paddingVertical:11,minHeight:44,justifyContent:'center',opacity:pressed?0.65:1})}>
      <Text style={{color:active?'white':pine,fontWeight:'600'}}>{label}</Text>
    </Pressable>
  );
  function exclude(items:string[]) {
    const avoid=items.every(i=>f.avoid.includes(i)) ?
      f.avoid.filter(i=>!items.includes(i)) : [...new Set([...f.avoid,...items])];
    setIndex(0);
    void save({avoid,basket:f.basket.filter(name=>
      !meals.find(m=>m.name===name)?.ingredients.some(i=>avoid.includes(i)))});
  }
  const insight=pattern && (['appetite','energy','mood'] as const).map(k=>{
    const entries=pattern.samples.filter(c=>c[k]!=null);
    const low=entries.filter(c=>(c[k]??5)<=2).length;
    if(entries.length<3)return null;
    return <Text key={k} style={j.body}>You rated {k} low on {low} of {entries.length} previous day {pattern.day} check-ins at this dose.</Text>;
  }).filter(Boolean);
  const start=sample ? new Date(sample) : new Date();
  start.setDate(start.getDate()-6);
  const week=f.logs.filter(l=>l.day>=localDay(start)&&l.day<=day);
  const positive=week.filter(l=>l.rating==='Good fit');
  const rated=week.filter(l=>l.rating);
  const energy=week.filter(l=>l.energy);
  const {light,reason}=mealContext(today,pattern);
  const lead=light?'Something small':
    (today?.energy??5)<=2||(today?.mood??5)<=2?'Keep it simple':'What sounds good?';
  const detail=!f.ready?'Choose ingredients to skip, then explore ideas that fit your day.':
    current?current.name+' · '+current.minutes+' min':'Adjust your filters to see more ideas.';
  function entry(l:MealLog) {
    const key=l.day+l.name;
    const active=expanded===key;
    const change=(patch:Partial<MealLog>)=>void save({logs:f.logs.map(v=>v===l?{...l,...patch}:v)},undefined,'Feedback saved',key);
    const check=checks.find(c=>c.day===l.day);
    return <View key={l.day+l.name} style={j.card}>
      <Pressable accessibilityRole="button" accessibilityState={{expanded:active}}
        onPress={()=>{setExpanded(active?'':key);setNotice('')}} disabled={busy}>
      <Text style={j.label}>{l.day===day?'TODAY':l.day}</Text>
      <Text style={j.heading}>{l.name}</Text>
      <Text style={j.body}>{l.rating??'Unrated'}{l.energy?' · Energy '+l.energy.toLowerCase():''}</Text>
      <Text style={j.link}>{active?'Close':l.rating||l.energy?'Review feedback':'Rate meal'}</Text>
      </Pressable>
      {active&&<>
      {!!notice&&<Text accessibilityLiveRegion="polite" style={j.link}>✓ {notice}</Text>}
      {check && <Text style={j.body}>Daily check-in · Mood {check.mood??'—'}/5 · Energy {check.energy??'—'}/5</Text>}
      <Text style={j.body}>How did it sit?</Text>
      <View style={j.row}>{(['Good fit','Uncomfortable'] as const).map(v=>
        button(v,()=>change({rating:l.rating===v?null:v}),l.rating===v))}</View>
      {l.rating==='Uncomfortable'&&<Text style={j.body}>The most recent comfort rating controls whether this meal appears in suggestions.</Text>}
      <Text style={j.body}>Energy afterward</Text>
      <View style={j.row}>{(['Lower','Same','Higher'] as const).map(v=>
        button(v,()=>change({energy:l.energy===v?null:v}),l.energy===v))}</View>
      {button('Remove entry',()=>void save({logs:f.logs.filter(v=>v!==l)}))}
      </>}
    </View>;
  }
  return <View style={j.card}>
    {!history&&<Image source={require('../assets/nourish.jpg')} style={{width:'100%',height:100,borderRadius:14}} accessible={false}/>}
    <Text style={j.label}>NOURISH{pattern?'  ·  SHOT WEEK, DAY '+pattern.day:''}</Text>
    <Text style={j.heading}>{history?'Your food journal':lead}</Text>
    <Text style={j.body}>{history?week.length+' meals logged in the last seven days':detail}</Text>
    {history&&insight?.length?<View style={{gap:6}}>{insight}
      <Text style={j.body}>Low means 1 or 2 out of 5. These observations don’t explain what caused the changes.</Text>
    </View>:null}
    <View style={j.row}>
      {button(history?'Review meals':f.ready?'Explore meals':'Find meal ideas',
        ()=>open(history?'My meals':f.ready?'Ideas':'Filters'),true)}
      {!history&&!!f.logs.length&&button('Meals & ratings',()=>open('My meals'))}
      {!history&&button(today?'Update check-in':'Check in',checkIn)}
    </View>
    {page && <Modal visible presentationStyle="pageSheet" animationType="slide" onRequestClose={()=>open(null)}>
      <ScrollView key={page} contentContainerStyle={j.page}>
        <View style={[j.row,{justifyContent:'space-between'}]}>
          <Text style={j.title}>Nourish</Text>{button('Done',()=>open(null))}
        </View>
        {sample&&<Text style={j.body}>Sample meals · Changes aren’t saved</Text>}
        <View style={j.row}>{(['Ideas','My meals','Groceries','Filters'] as const).map(p=>button(p,()=>open(p),page===p))}</View>
        {!!error&&<Text accessibilityRole="alert" style={j.body}>{error}</Text>}
        {page==='Filters'&&<>
          <Text style={j.heading}>What should we leave out?</Text>
          <Text style={j.body}>Select ingredients to exclude. Filters cover listed ingredients only. Check food labels, preparation and cross-contact for allergies.</Text>
          <View style={j.row}>{Object.entries(groups).map(([k,v])=>button(k,()=>exclude(v),v.every(i=>f.avoid.includes(i))))}</View>
          {button('Five minutes or less',()=>void save({quick:!f.quick}),f.quick)}
          {button('Show matching ideas',()=>{setOnlySaved(false);setIndex(0);void save({ready:true},'Ideas')},true)}
          <Text style={j.label}>INDIVIDUAL EXCLUSIONS</Text>
          <View style={j.row}>{ingredients.map(i=>button(i,()=>exclude([i]),f.avoid.includes(i)))}</View>
        </>}
        {page==='Ideas'&&<>
          <Text style={j.heading}>{lead}</Text>
          {pattern&&<Text style={j.body}>Day {pattern.day} of your week, counting your logged shot as day 1. Today’s check-in takes priority.</Text>}
          {!!reason && <Text style={j.body}>{reason}</Text>}
          {insight?.[0]}
          {today?.symptoms.includes('Nausea')&&<Text style={j.body}>Pick what feels manageable. Contact your care team for persistent symptoms. Seek urgent care if you can’t keep fluids down.</Text>}
          {button('Favorites only',()=>{setOnlySaved(!onlySaved);setIndex(0)},onlySaved)}
          {current?<View style={j.card}>
            <Text style={j.label}>{current.minutes} MIN · {current.small?'SMALL PLATE':'MEAL IDEA'} · {index%filtered.length+1}/{filtered.length}</Text>
            <Text style={j.heading}>{current.name}</Text>
            <Text style={j.body}>{current.ingredients.join('  ·  ')}</Text>
            <Text style={j.body}>Assembly time assumes cooked ingredients where needed. Check labels for allergens.</Text>
            <View style={j.row}>
              {filtered.length>1&&button('Swap',()=>setIndex(index+1))}
              {button(f.favorites.includes(current.name)?'Saved':'Save favorite',
                ()=>void save({favorites:toggle(f.favorites,current.name)}),f.favorites.includes(current.name))}
              {button(f.basket.includes(current.name)?'Remove from groceries':'Add to groceries',
                ()=>void save({basket:toggle(f.basket,current.name)}))}
            </View>
            {f.logs.some(l=>l.day===day&&l.name===current.name)?
              button('Logged today · rate meal',()=>{
                open('My meals');setExpanded(day+current.name);
                setLimit(Math.max(limit,f.logs.findIndex(l=>l.day===day&&l.name===current.name)+1));
              },true):
              button('I ate this today',()=>void save({logs:[{day,name:current.name,rating:null,energy:null},...f.logs]},'My meals','Meal logged',day+current.name),true)}
            <Text style={j.body}>One entry per dish each day. Enter daily nutrition totals separately in your check-in.</Text>
          </View>:<>
            <Text style={j.body}>{f.ready?'No matches. Try changing your preferences or favorites.':'Review exclusions before viewing meals.'}</Text>
            {button('Food preferences',()=>open('Filters'))}
          </>}
        </>}
        {page==='Groceries'&&<View style={j.card}>
          <Text style={j.heading}>Shopping list</Text>
          {!choices.length&&<Text style={j.body}>Add meals from Ideas to combine ingredients here.</Text>}
          {groceries.map(i=><Text key={i} style={j.body}>•  {i}</Text>)}
          {choices.map(m=>button('Remove '+m.name,()=>void save({basket:toggle(f.basket,m.name)})))}
        </View>}
        {page==='My meals'&&<>
          <Text style={j.heading}>Last seven days</Text>
          {!!rated.length&&<Text style={j.body}>{positive.length} of {rated.length} rated meals felt comfortable.</Text>}
          {!!energy.length&&<Text style={j.body}>You reported higher energy after {energy.filter(l=>l.energy==='Higher').length} of {energy.length} meals with energy feedback.</Text>}
          {!week.length&&<Text style={j.body}>No meals logged this week. Log one from Ideas.</Text>}
          <Text style={j.label}>MEAL HISTORY · TAP TO RATE</Text>
          {f.logs.slice(0,limit).map(entry)}
          {f.logs.length>limit&&button('Show more',()=>setLimit(limit+10))}
        </>}
      </ScrollView>
    </Modal>}
  </View>;
}
