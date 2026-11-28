import { useCallback,useEffect,useState } from 'react';
import { AppState,Pressable,StyleSheet,Text,View } from 'react-native';
import Purchases,{type CustomerInfo} from 'react-native-purchases';
import { configurePurchases,hasPremium } from './lib/subscriptions';
import Onboarding from './components/Onboarding';
import Home from './components/Home';
import Preview from './components/Preview';
import Archive from './components/Archive';
import Paywall from './components/Paywall';
import { loadProfile } from './store/profile';

export default function App(){
 const [profile,setProfile]=useState<boolean|null>(null);
 const [error,setError]=useState(false);
 const [ready,setReady]=useState(false);
 const [info,setInfo]=useState<CustomerInfo|null>(null);
 const [clock,setClock]=useState(Date.now());
 const [screen,setScreen]=useState<'preview'|'paywall'|'archive'>('preview');
 const [previous,setPrevious]=useState<'preview'|'archive'>('preview');
 const refreshProfile=useCallback(async()=>{try{const p=await loadProfile();setProfile(!!p);setError(false);if(p)setScreen('archive');}catch{setError(true);}},[]);
 useEffect(()=>{void refreshProfile();},[refreshProfile]);
 useEffect(()=>{
   let live=true;let installed=false;
   const listener=(customer:CustomerInfo)=>{if(live){setInfo(customer);setClock(Date.now());}};
   const refresh=()=>{if(installed)void Purchases.getCustomerInfo().then(listener).catch(()=>{if(live)setClock(Date.now());});};
   try{installed=configurePurchases();setReady(installed);if(installed){Purchases.addCustomerInfoUpdateListener(listener);refresh();}}catch{setReady(false);}
   const state=AppState.addEventListener('change',s=>{if(s==='active'){setClock(Date.now());refresh();}});
   const timer=setInterval(()=>{setClock(Date.now());refresh();},60000);
   return()=>{live=false;clearInterval(timer);state.remove();if(installed)Purchases.removeCustomerInfoUpdateListener(listener);};
 },[]);
 const onInfo=(customer:CustomerInfo)=>{setInfo(customer);setClock(Date.now());};
 const active=hasPremium(info,clock);
 const reset=()=>{setProfile(false);setScreen('preview');};
 const subscribe=(from:'preview'|'archive')=>{setPrevious(from);setScreen('paywall');};
 if(error)return <View style={s.center}><Text>Could not open local records.</Text><Pressable onPress={()=>{void refreshProfile();}}><Text style={s.link}>Retry</Text></Pressable></View>;
 if(profile===null)return <View style={s.center}><Text>Opening your journal…</Text></View>;
 if(active)return profile?<Home onReset={reset}/>:<Onboarding onComplete={()=>setProfile(true)}/>;
 if(screen==='paywall')return <Paywall ready={ready} onInfo={onInfo} onBack={()=>setScreen(previous)}/>;
 if(profile&&screen==='archive')return <Archive onReset={reset} onSubscribe={()=>subscribe('archive')} onPreview={()=>setScreen('preview')}/>;
 return <Preview onSubscribe={()=>subscribe('preview')} onArchive={profile?()=>setScreen('archive'):undefined}/>;
}
const s=StyleSheet.create({center:{flex:1,alignItems:'center',justifyContent:'center',gap:18},link:{color:'#176B55',fontWeight:'700'}});
