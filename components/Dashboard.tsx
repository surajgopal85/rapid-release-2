import {useEffect,useState,type ReactNode} from 'react';
import {AccessibilityInfo,Animated,AppState,Easing,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import Svg,{Path,Circle} from 'react-native-svg';
import {journal as j,ink,pine,paper,serif,Masthead} from './JournalDesign';
import {daylight} from '../lib/daylight';

const icons={
 Today:'M3 17h18M6 21h12M6 14a6 6 0 0112 0M12 2v2M3 6l2 2M21 6l-2 2',
 Progress:'M3 4v16h18M6 15l5-6 4 3 6-8',
 Log:'M12 4v16M4 12h16',
 Journal:'M4 5q4-2 8 0 4-2 8 0v15q-4-2-8 0-4-2-8 0ZM12 5v15',
 You:'M16 7a4 4 0 11-8 0 4 4 0 018 0ZM4 21a8 7 0 0116 0'
};
export type Panel=keyof typeof icons;
const panels=Object.keys(icons) as Panel[];

export function Dashboard({panel,select,children,sample=false,locked=false}:{
 panel:Panel;select:(p:Panel)=>void;children:ReactNode;sample?:boolean;locked?:boolean
}){
 return <View style={{flex:1,backgroundColor:paper}}>
  <ScrollView key={panel} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentInsetAdjustmentBehavior="never" contentContainerStyle={[j.page,{paddingTop:66,paddingBottom:30,width:'100%',maxWidth:680,alignSelf:'center'}]}>
   <Masthead tag={sample?'SAMPLE':'MY JOURNAL'}/>
   <View style={{gap:3}}>
    <Text accessibilityRole="header" style={j.title}>{panel==='Log'?'New entry':panel}</Text>
    {sample?<Text style={j.body}>Sample journal · Changes aren’t saved</Text>:panel==='Today'?<Text style={j.body}>{new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</Text>:null}
   </View>
   {children}
  </ScrollView>
  <View style={s.bar}>{panels.map(name=>{
   const active=panel===name,central=name==='Log',color=active?pine:'#52675F';
   return <Pressable key={name} accessibilityRole="tab" accessibilityLabel={name}
     accessibilityState={{selected:active,disabled:locked}} disabled={locked}
     onPress={()=>select(name)} style={({pressed})=>[s.item,{opacity:pressed ? 0.6 : 1}]}>
    <View style={[s.icon,active&&{backgroundColor:'#DDEDE1'},central&&s.plus]}>
     <Svg width={23} height={23} viewBox="0 0 24 24" accessible={false}>
      <Path d={icons[name]} fill="none" stroke={central?ink:color} strokeWidth={active?2.3:1.75} strokeLinecap="round" strokeLinejoin="round"/>
     </Svg>
    </View>
    <Text style={{fontSize:12,textAlign:'center',color,fontWeight:active?'700':'500'}}>{name}</Text>
   </Pressable>
  })}</View>
 </View>
}

export function Landscape({label,title,detail,children}:{label:string;title:string;detail:string;children?:ReactNode}){
 const [hour,setHour]=useState(()=>new Date().getHours());
 const [rise]=useState(()=>new Animated.Value(1));
 useEffect(()=>{
  const update=()=>setHour(new Date().getHours());
  const timer=setInterval(update,60000);
  const app=AppState.addEventListener('change',update);
  let live=true,changed=false;
  const motion=AccessibilityInfo.addEventListener('reduceMotionChanged',reduce=>{
   changed=true;
   if(reduce){rise.stopAnimation();rise.setValue(1);}
  });
  void AccessibilityInfo.isReduceMotionEnabled().then(reduce=>{
   if(!live||reduce||changed)return;
   rise.setValue(0);
   Animated.timing(rise,{toValue:1,duration:1150,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start();
  }).catch(()=>{});
  return ()=>{live=false;clearInterval(timer);app.remove();motion.remove();rise.stopAnimation();};
 },[rise]);
 const theme=daylight(hour);
 return <View style={[j.hero,{backgroundColor:theme.sky}]}>
  <View style={{padding:20,paddingBottom:0,gap:9}}>
   <Text style={[j.label,{color:'#F7EAD6'}]}>{label}</Text>
   <Text accessibilityLiveRegion="polite" style={{fontFamily:serif,fontSize:30,color:'white'}}>{title}</Text>
   <Text style={{color:'#F4F5EB',fontSize:15,lineHeight:21}}>{detail}</Text>
   {children}
  </View>
  <View pointerEvents="none" accessible={false} style={{height:87,overflow:'hidden'}}>
   <Animated.View style={{position:'absolute',right:'12%',top:10,transform:[{translateY:rise.interpolate({inputRange:[0,1],outputRange:[64,0]})}]}}>
    <Svg width={68} height={68}><Circle cx={34} cy={34} r={33} fill={theme.orb}/>{theme.name==='Night'&&<Circle cx={46} cy={23} r={27} fill={theme.sky}/>}</Svg>
   </Animated.View>
   <Svg width="100%" height={87} viewBox="0 0 360 87" preserveAspectRatio="none">
    <Path d="M0 62 Q74 10 160 51 T360 36 V87 H0Z" fill={theme.far} opacity={.6}/>
    <Path d="M0 69 C120 97 177 14 277 54 Q321 69 360 56 V87 H0Z" fill={theme.far}/>
    <Path d="M0 44 C100 36 148 90 271 67 Q324 50 360 62 V87 H0Z" fill={theme.near}/>
    <Path d="M0 60 Q40 55 108 73 T272 78 T360 71" stroke="#FAEED6" opacity={.72} strokeWidth={1.3} fill="none"/>
   </Svg>
  </View>
 </View>
}

export function Metric({label,value,open}:{label:string;value:string;open:()=>void}){
 return <Pressable accessibilityRole="button" onPress={open} style={({pressed})=>[j.card,{padding:15,flexBasis:135,flexGrow:1,gap:7,backgroundColor:pressed?'#E4EFE3':'#FFFEFA'}]}>
  <Text style={j.label}>{label} ↗</Text><Text style={j.heading}>{value}</Text>
 </Pressable>
}

const s=StyleSheet.create({
 bar:{flexDirection:'row',backgroundColor:'#FFFEFA',paddingTop:8,paddingBottom:30,borderTopWidth:1,borderColor:'#E4E6DA'},
 item:{flex:1,alignItems:'center',gap:4,minHeight:54},
 icon:{width:46,height:32,borderRadius:17,alignItems:'center',justifyContent:'center'},
 plus:{height:44,width:44,borderRadius:22,marginTop:-12,backgroundColor:'#FFBF86'}
});
