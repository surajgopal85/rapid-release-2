import { useCallback,useEffect,useRef,useState } from 'react';
import { Pressable,ScrollView,StyleSheet,Text,View } from 'react-native';
import { loadProfile,type Profile } from '../store/profile';
import { loadDoses,deleteDose,type Dose } from '../store/doses';
import { loadWeights,deleteWeight,type WeightEntry } from '../store/weights';
import { loadCheckIns,deleteCheckIn,type CheckIn } from '../store/checkins';
import { cancelJournalReminder } from '../lib/reminders';
import { loadInventory,deleteInventory } from '../store/organization';
import type { InventoryItem } from '../lib/organization';
import { exportHistory,deleteLocalData } from '../store/data';

export default function Archive({onReset,onSubscribe,onPreview}: {onReset:()=>void;onSubscribe:()=>void;onPreview:()=>void}){
 const [profile,setProfile]=useState<Profile|null>(null);
 const [doses,setDoses]=useState<Dose[]>([]);const [weights,setWeights]=useState<WeightEntry[]>([]);const [checkins,setCheckins]=useState<CheckIn[]>([]);
 const [inventory,setInventory]=useState<InventoryItem[]>([]);
 const [busy,setBusy]=useState(false);const [notice,setNotice]=useState('');const [confirm,setConfirm]=useState('');
 const lock=useRef(false);
 const refresh=useCallback(async()=>{setProfile(await loadProfile());setDoses(await loadDoses());setWeights(await loadWeights());setCheckins(await loadCheckIns());setInventory(await loadInventory());},[]);
 useEffect(()=>{void refresh().catch(()=>setNotice('Could not load all records. Retry.'));},[refresh]);
 const run=async(work:()=>Promise<void>,reload=true)=>{if(lock.current)return;lock.current=true;setBusy(true);setNotice('');
 try{await work();setConfirm('');if(reload)await refresh();}catch{setNotice('Could not complete the action. Check your history and try again.');}finally{lock.current=false;setBusy(false);}};
 const action=(title:string,fn:()=>void)=><Pressable disabled={busy} onPress={fn}><Text style={s.link}>{title}</Text></Pressable>;
 const remove=(key:string,fn:()=>Promise<void>)=>action(confirm===key?'Confirm permanent deletion':'Delete record',()=>{if(confirm===key){void run(fn);}else setConfirm(key);});
 return <ScrollView contentContainerStyle={s.container}>
  <Text style={s.title}>Your records</Text><Text style={s.body}>Read, export or delete your records without a subscription. Subscribe to resume tracking and editing.</Text>
  {action('See subscription plans',onSubscribe)}{action('Explore the sample journal',onPreview)}
  {!!notice&&<Text style={s.notice}>{notice}</Text>}{action('Refresh history',()=>{void run(refresh,false);})}
  {profile&&<View style={s.card}><Text style={s.heading}>Recorded plan</Text><Text>{profile.brand} · {profile.medication} · {profile.form}</Text><Text>{profile.doseMg} mg · {profile.scheduleDay} · Starting weight {profile.startWeightLb} lb</Text></View>}
  <Text style={s.heading}>Medication history ({doses.length})</Text>
  {doses.map(d=><View key={d.id} style={s.card}><Text>{d.brand??'Medication unknown'} · {d.doseMg} mg{d.site?' · '+d.site:''}</Text><Text>{new Date(d.takenAt).toLocaleString()}</Text>{remove('d'+d.id,()=>deleteDose(d.id))}</View>)}
  <Text style={s.heading}>Weight history ({weights.length})</Text>
  {weights.map(w=><View key={w.id} style={s.card}><Text>{w.weightLb} lb · {new Date(w.loggedAt).toLocaleString()}</Text>{remove('w'+w.id,()=>deleteWeight(w.id))}</View>)}
  <Text style={s.heading}>Check-ins ({checkins.length})</Text>
  {checkins.map(c=><View key={c.day} style={s.card}><Text>{c.day} · Appetite {c.appetite??'—'} · Energy {c.energy??'—'}</Text><Text>{c.symptoms.join(', ')||'No symptoms recorded'}</Text>{!!c.notes&&<Text>{c.notes}</Text>}{remove('c'+c.day,()=>deleteCheckIn(c.day))}</View>)}
  <Text style={s.heading}>Inventory ({inventory.length})</Text>
  {inventory.map(item=><View key={item.id} style={s.card}><Text>{item.name} · {item.quantity} {item.unit.toLowerCase()}</Text><Text>Updated {new Date(item.updatedAt).toLocaleString()}</Text>{remove('i'+item.id,()=>deleteInventory(item.id))}</View>)}
  <Text style={s.body}>CSV includes sensitive records. Share only with a trusted destination.</Text>
  {action('Turn off journal reminder',()=>{void run(async()=>{await cancelJournalReminder();setNotice('Reminder turned off.');},false);})}
  {action('Export CSV',()=>{void run(exportHistory,false);})}
  <Text style={s.body}>Local deletion does not remove external copies or cancel Apple subscriptions.</Text>
  {action(confirm==='all'?'Confirm deletion of all local records':'Delete all local records',()=>{if(confirm==='all'){void run(async()=>{await deleteLocalData();onReset();},false);}else setConfirm('all');})}
  {!!confirm&&action('Cancel deletion',()=>setConfirm(''))}
 </ScrollView>;
}
const s=StyleSheet.create({container:{padding:24,paddingTop:64,paddingBottom:48,gap:15,backgroundColor:'#F5F6F0',flexGrow:1},title:{fontSize:32,fontWeight:'700',color:'#173D32'},heading:{fontSize:19,fontWeight:'700',color:'#173D32'},body:{color:'#53645C',lineHeight:20},card:{padding:14,gap:7,borderRadius:16,backgroundColor:'white'},link:{color:'#176B55',fontWeight:'700',paddingVertical:8},notice:{color:'#A12822'}});
