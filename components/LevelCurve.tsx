import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polyline, Line } from 'react-native-svg';
import { referenceSeries, supportedModel } from '../lib/curve';
import type { Profile } from '../store/profile';

const W = 320;
const H = 132;
const PAD = 12;

export default function LevelCurve({ profile }: { profile: Profile }) {
  const model = supportedModel(profile);
  if (!model) return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Medication reference curve</Text>
      <Text style={styles.fine}>An educational curve is not available for this medication or formulation. Your dose log still works.</Text>
    </View>
  );

  const points = referenceSeries(model);
  const x = (hour: number) => PAD + hour / 168 * (W - 2 * PAD);
  const y = (relative: number) => H - PAD - relative * (H - 2 * PAD);

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{profile.medication} · reference curve</Text>
      <Text style={styles.fine}>Illustrative weekly pattern at steady state, not your personal medication level.</Text>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        <Line x1={PAD} x2={W - PAD} y1={H - PAD} y2={H - PAD} stroke="#C7D2CE" />
        <Polyline points={points.map(p => `${x(p.hour)},${y(p.relative)}`).join(' ')}
          fill="none" stroke="#0E7C66" strokeWidth={2.5} />
      </Svg>
      <Text style={styles.axis}>Illustrative day 0 — day 7 · relative scale, no units</Text>
      <Text style={styles.fine}>This example is not based on your dose history, weight, schedule or lab results. Individual levels and effects vary. Do not use it to time, skip or change medication. Ask your prescriber before making medical decisions.</Text>
      <Text style={styles.source}>Model: {model === 'semaglutide' ? 'Overgaard et al. (2018), doi:10.1007/s13300-018-0458-5' : 'Schneck et al. (2024), doi:10.1002/psp4.13099'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  title: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  axis: { color: '#52605B', fontSize: 12, textAlign: 'center' },
  fine: { color: '#52605B', fontSize: 13, lineHeight: 18, textAlign: 'center' },
  source: { color: '#52605B', fontSize: 12, textAlign: 'center' },
});
