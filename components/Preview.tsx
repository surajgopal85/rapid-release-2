import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ProgressCard from './ProgressCard';

export default function Preview({onSubscribe,onArchive}: {onSubscribe:()=>void;onArchive?:()=>void}) {
  const [tab,setTab]=useState<'Today'|'Progress'|'Journal'>('Today');
  const [logged,setLogged]=useState(false);
  const [mood,setMood]=useState('Not selected');
  // Fixed synthetic records; never read or write the database from preview.
  const sample=[{id:1,weightLb:185,loggedAt:'2026-10-01T12:00:00Z'},{id:2,weightLb:183.6,loggedAt:'2026-10-08T12:00:00Z'},{id:3,weightLb:184,loggedAt:'2026-10-15T12:00:00Z'},{id:4,weightLb:182.7,loggedAt:'2026-10-22T12:00:00Z'}];
  return <ScrollView contentContainerStyle={s.container}>
    <Text style={s.eyebrow}>GLP-1 JOURNAL · INTERACTIVE DEMO</Text>
    <Text style={s.title}>A little more clarity.</Text>
    <Text style={s.body}>Explore a fictional journal before subscribing. Nothing you do here is saved to your personal records.</Text>
    <View style={s.tabs}>{(['Today','Progress','Journal'] as const).map(t=><Pressable key={t} accessibilityRole="tab" accessibilityState={{selected:t===tab}} style={[s.tab,t===tab&&s.selected]} onPress={()=>setTab(t)}><Text style={t===tab?s.white:s.link}>{t}</Text></Pressable>)}</View>
    {tab==='Today'&&<><View style={s.hero}><Text style={s.white}>EXAMPLE MEDICATION JOURNAL</Text><Text style={s.heroTitle}>{logged?'Example recorded':'Your dose log'}</Text><Text style={s.white}>Keep a record of medication already taken.</Text><Pressable accessibilityRole="button" onPress={()=>setLogged(v=>!v)} style={s.light}><Text style={s.link}>{logged?'Undo sample log':'Try a sample log'}</Text></Pressable></View>
    <View style={s.card}><Text style={s.heading}>Try a daily check-in</Text><Text style={s.body}>Example energy rating · {mood}</Text><View style={s.tabs}>{['Low','Medium','High'].map(m=><Pressable key={m} onPress={()=>setMood(m)} style={[s.tab,m===mood&&s.selected]}><Text style={m===mood?s.white:s.link}>{m}</Text></Pressable>)}</View></View></>}
    {tab==='Progress'&&<><ProgressCard weights={sample} startWeight={185}/><Text style={s.body}>Fictional weights for demonstration only. These are not typical or expected results.</Text></>}
    {tab==='Journal'&&<View style={s.card}><Text style={s.heading}>Your history, organized</Text><Text style={s.body}>Sample journal · 3 entries</Text>{['Oct 22 · Weight entry','Oct 19 · Medication recorded','Oct 18 · Daily check-in'].map(x=><Text key={x} style={s.record}>{x}</Text>)}</View>}
    <Pressable onPress={onSubscribe} style={s.primary}><Text style={s.white}>See subscription plans</Text></Pressable>
    {onArchive&&<Pressable onPress={onArchive}><Text style={s.link}>View my existing records</Text></Pressable>}
  </ScrollView>;
}
const s=StyleSheet.create({container:{padding:24,paddingTop:64,paddingBottom:48,gap:16,flexGrow:1,backgroundColor:'#F5F6F0'},eyebrow:{color:'#46645A',fontSize:11,fontWeight:'700',letterSpacing:1.2},title:{fontSize:38,fontWeight:'700',color:'#173D32'},body:{color:'#53645C',lineHeight:21},tabs:{flexDirection:'row',gap:8,flexWrap:'wrap'},tab:{flex:1,minWidth:80,padding:12,backgroundColor:'white',borderRadius:14,alignItems:'center'},selected:{backgroundColor:'#176B55'},link:{color:'#176B55',fontWeight:'700'},white:{color:'white',fontWeight:'600'},hero:{backgroundColor:'#173D32',borderRadius:26,padding:22,gap:13},heroTitle:{color:'white',fontSize:27,fontWeight:'700'},light:{backgroundColor:'white',padding:14,borderRadius:13,alignItems:'center'},card:{backgroundColor:'white',borderRadius:24,padding:20,gap:14},heading:{fontSize:22,fontWeight:'700',color:'#173D32'},record:{paddingVertical:10,color:'#53645C',borderBottomWidth:1,borderBottomColor:'#E2E8DF'},primary:{backgroundColor:'#176B55',borderRadius:16,padding:17,alignItems:'center'}});
