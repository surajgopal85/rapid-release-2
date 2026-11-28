import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polyline, Line, Circle } from 'react-native-svg';
import { levelSeries } from '../lib/curve';
import type { Profile } from '../store/profile';
import type { Dose } from '../store/doses';

const W = 340;
const H = 160;
const PAD = 8;

export default function LevelCurve({ profile, doses }: { profile: Profile; doses: Dose[] }) {
  const { points, nowT, max } = levelSeries(doses, profile);
  const totalT = points[points.length - 1].t;

  const x = (t: number) => PAD + (t / totalT) * (W - 2 * PAD);
  const y = (v: number) => H - PAD - (v / max) * (H - 2 * PAD);

  const past = points.filter((p) => p.t <= nowT);
  const future = points.filter((p) => p.t >= nowT);
  const toStr = (pts: typeof points) => pts.map((p) => `${x(p.t)},${y(p.level)}`).join(' ');

  const nowPoint = past[past.length - 1];
  const pct = Math.round((nowPoint.level / max) * 100);

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Your level · ~{pct}% of peak</Text>
      <Svg width={W} height={H}>
        <Polyline points={toStr(past)} fill="none" stroke="#0E7C66" strokeWidth={2.5} />
        <Polyline
          points={toStr(future)}
          fill="none"
          stroke="#0E7C66"
          strokeWidth={2}
          strokeDasharray="5,5"
          opacity={0.6}
        />
        <Line x1={x(nowT)} y1={PAD} x2={x(nowT)} y2={H - PAD} stroke="#ccc" strokeWidth={1} />
        <Circle cx={x(nowPoint.t)} cy={y(nowPoint.level)} r={4} fill="#0E7C66" />
      </Svg>
      <Text style={styles.axis}>← 14 days ago · today · projected 7 days →</Text>
      <Text style={styles.fine}>
        Estimate based on published half-life ({profile.medication}). For visualization only — not a measurement and not medical advice.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6 },
  title: { fontSize: 17, fontWeight: '700' },
  axis: { color: '#888', fontSize: 12 },
  fine: { color: '#888', fontSize: 11, lineHeight: 15, textAlign: 'center' },
});
