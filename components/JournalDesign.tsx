import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

export const ink = '#123E38',
  pine = '#106557',
  paper = '#F8F6EF';
export const serif = Platform.OS === 'ios' ? 'Georgia' : 'serif';
export const journal = StyleSheet.create({
  page: {
    flexGrow: 1,
    backgroundColor: paper,
    paddingHorizontal: 20,
    paddingTop: 66,
    paddingBottom: 54,
    gap: 16,
  },
  title: { fontFamily: serif, fontSize: 38, letterSpacing: -1, color: ink },
  heading: { fontFamily: serif, fontSize: 24, color: ink },
  label: { color: '#44645A', fontSize: 11, fontWeight: '700', letterSpacing: 1.4 },
  body: { fontSize: 15, lineHeight: 22, color: '#486159' },
  card: {
    backgroundColor: '#FFFEFA',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E7E5DA',
    padding: 19,
    gap: 12,
  },
  hero: { backgroundColor: ink, borderRadius: 24, overflow: 'hidden' },
  primary: {
    backgroundColor: pine,
    borderRadius: 17,
    minHeight: 54,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  white: { color: 'white', textAlign: 'center', fontSize: 16, fontWeight: '600' },
  link: { color: pine, fontWeight: '600', fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
});
export function Masthead({ tag }: { tag: string }) {
  return (
    <View style={journal.row}>
      <Svg width={34} height={34} viewBox="0 0 34 34" accessible={false}>
        <Circle cx={17} cy={17} r={17} fill={ink} />
        <Path d="M8 18 A9 9 0 0 1 26 18 Z" fill="#FFBF86" />
        <Path d="M7 21 H27 M11 25 H23" stroke="#BCE1C7" strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
      <Text style={{ fontFamily: serif, color: ink, fontSize: 20, flexGrow: 1 }}>GLP-1 Tracker</Text>
      <Text style={journal.label}>{tag}</Text>
    </View>
  );
}
export function Horizon() {
  return (
    <View accessible={false} pointerEvents="none" style={{ height: 74, marginTop: -4 }}>
      <Svg width="100%" height={74} viewBox="0 0 360 74" preserveAspectRatio="xMaxYMid slice">
        <Circle cx={286} cy={40} r={32} fill="#FFBF86" />
        <Path d="M0 52 Q74 2 160 41 T360 26 V74 H0Z" fill="#4A8876" />
        <Path d="M0 59 C120 87 177 4 277 44 Q321 59 360 46 V74 H0Z" fill="#86B8A0" />
        <Path d="M0 34 C100 26 148 90 271 57 Q324 40 360 52 V74 H0Z" fill="#236555" />
        <Path d="M0 50 Q40 45 108 63 T272 68 T360 61" stroke="#B3D6B8" strokeWidth={1.3} fill="none" />
      </Svg>
    </View>
  );
}

const recordColors = {
  Medication: '#FCE6CF',
  Weight: '#DDEDE5',
  'Check-in': '#E9E5F6',
  Inventory: '#DFEBF5',
  Meal: '#F8EAC1',
};

export function RecordSummary({kind, value, at, detail}: {
  kind: keyof typeof recordColors;
  value: string;
  at?: string;
  detail?: string;
}) {
  const date = at ? new Date(at) : null;
  return (
    <View style={{gap: 7}}>
      <View style={[journal.row, {justifyContent:'space-between'}]}>
        <View style={{backgroundColor:recordColors[kind], paddingHorizontal:10, paddingVertical:6, borderRadius:10}}>
          <Text style={[journal.label,{color:ink}]}>{kind.toUpperCase()}</Text>
        </View>
        {date && <Text style={journal.body}>{date.toLocaleDateString(undefined,
          {month:'short', day:'numeric', year:'numeric'})}</Text>}
      </View>
      <Text style={{color:ink,fontSize:20,fontWeight:'600',fontVariant:['tabular-nums']}}>{value}</Text>
      {(date || detail) && <Text style={journal.body}>{[
        date?.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}), detail
      ].filter(Boolean).join('  ·  ')}</Text>}
    </View>
  );
}
