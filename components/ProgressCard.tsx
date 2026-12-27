import { journal } from './JournalDesign';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polyline, Circle, Line } from 'react-native-svg';
import { orderedWeights, type WeightPoint } from '../lib/progress';

export default function ProgressCard({
  weights,
  startWeight,
}: {
  weights: WeightPoint[];
  startWeight: number;
}) {
  const points = orderedWeights(weights).slice(-90);
  const last = points[points.length - 1];
  const min = Math.min(...points.map((p) => p.weightLb));
  const max = Math.max(...points.map((p) => p.weightLb));
  const spread = Math.max(max - min, 1);
  const low = min - (spread - (max - min)) / 2;
  const start = points.length ? Date.parse(points[0].loggedAt) : 0;
  const span = last ? Math.max(Date.parse(last.loggedAt) - start, 1) : 1;
  const x = (p: WeightPoint) => 12 + ((Date.parse(p.loggedAt) - start) / span) * 286;
  const y = (p: WeightPoint) => 104 - ((p.weightLb - low) / spread) * 84;
  return (
    <View style={journal.card}>
      <Text style={s.label}>WEIGHT JOURNAL</Text>
      <Text style={journal.title}>
        {last ? last.weightLb.toFixed(1) + ' lb' : 'Your first weigh-in'}
      </Text>
      {last && Number.isFinite(startWeight) && startWeight > 0 && (
        <Text style={s.muted}>
          {last.weightLb - startWeight > 0 ? '+' : ''}
          {(last.weightLb - startWeight).toFixed(1)} lb from recorded starting weight
        </Text>
      )}
      {points.length >= 2 ? (
        <>
          <Svg
            width="100%"
            height={120}
            viewBox="0 0 310 120"
            accessibilityLabel="Weight history line chart"
          >
            {[20, 62, 104].map((v) => (
              <Line key={v} x1={12} x2={298} y1={v} y2={v} stroke="#DCE5DC" />
            ))}
            <Polyline
              points={points.map((p) => x(p) + ',' + y(p)).join(' ')}
              fill="none"
              stroke="#176B55"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {points.length <= 14 &&
              points
                .slice(0, -1)
                .map((p) => (
                  <Circle
                    key={p.id}
                    cx={x(p)}
                    cy={y(p)}
                    r={3}
                    stroke="#176B55"
                    strokeWidth={2}
                    fill="white"
                  />
                ))}
            <Circle cx={x(last)} cy={y(last)} r={6} stroke="#123E38" strokeWidth={2} fill="#FFBF86" />
          </Svg>
          <View style={s.axis}>
            <Text style={s.muted}>{new Date(points[0].loggedAt).toLocaleDateString()}</Text>
            <Text style={s.muted}>{new Date(last.loggedAt).toLocaleDateString()}</Text>
          </View>
          <Text style={s.muted}>
            Recorded range: {min.toFixed(1)}–{max.toFixed(1)} lb · {points.length} entries
          </Text>
        </>
      ) : (
        <Text style={s.muted}>Log at least two weights to see your recorded trend.</Text>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 24,
    gap: 9,
    borderWidth: 1,
    borderColor: '#E2E8DF',
  },
  label: { color: '#46645A', fontSize: 11, letterSpacing: 1.4, fontWeight: '700' },
  muted: { fontSize: 13, color: '#53645C' },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
});
