import { validWeight } from '../lib/validation';
import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import Svg, { Polyline, Polygon, Circle, Line, Defs, LinearGradient, Stop } from 'react-native-svg';
import { journal as j, pine, ink } from './JournalDesign';
import { rangeWeights, type WeightPoint } from '../lib/progress';

export default function ProgressCard({
  weights,
  startWeight,
  doses = [],
  now = new Date(),
}: {
  weights: WeightPoint[];
  startWeight: number;
  doses?: { takenAt: string }[];
  now?: Date;
}) {
  const [days, setDays] = useState(0);
  const [id, setId] = useState<number>();
  const [width, setWidth] = useState(0);
  const raw = rangeWeights(weights, now, days);
  const points = raw.filter((p) => validWeight(p.weightLb));
  const last = points[points.length - 1],
    focus = points.find((p) => p.id === id) ?? last;
  const min = Math.min(...points.map((p) => p.weightLb)),
    max = Math.max(...points.map((p) => p.weightLb));
  const spread = Math.max(max - min, 1);
  const start = last ? Date.parse(points[0].loggedAt) : 0,
    end = last ? Date.parse(last.loggedAt) : 0;
  const x = (time: number) => 10 + (280 * (time - start)) / Math.max(1, end - start);
  const y = (p: WeightPoint) => 60 - (84 * (p.weightLb - (max + min) / 2)) / spread;
  const path = points.map((p) => x(Date.parse(p.loggedAt)) + ',' + y(p)).join(' ');
  const marks = doses.map((d) => Date.parse(d.takenAt)).filter((t) => t >= start && t <= end);
  const scrub = (pos: number) => {
    if (!width || !last) return;
    const distance = (p: WeightPoint) => Math.abs(x(Date.parse(p.loggedAt)) - (300 * pos) / width);
    setId(points.reduce((a, b) => (distance(b) <= distance(a) ? b : a)).id);
  };
  const delta = focus?.weightLb - startWeight;
  return (
    <View style={j.card}>
      <Text style={j.label}>WEIGHT JOURNAL</Text>
      <View style={{ flexDirection: 'row', backgroundColor: '#EAF0E6', borderRadius: 16 }}>
        {[7, 30, 90, 0].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityState={{ selected: n === days }}
            onPress={() => {
              setDays(n);
              setId(undefined);
            }}
            style={{
              flex: 1,
              minHeight: 44,
              justifyContent: 'center',
              borderRadius: 16,
              backgroundColor: n === days ? pine : 'transparent',
            }}
          >
            <Text
              style={{ color: n === days ? 'white' : ink, textAlign: 'center', fontWeight: '600' }}
            >
              {n ? n + 'D' : 'All'}
            </Text>
          </Pressable>
        ))}
      </View>
      {raw.length !== points.length && (
        <Text style={j.body}>
          Chart omits {raw.length - points.length} out-of-range entries. Review them in your
          records.
        </Text>
      )}
      {!focus ? (
        <Text style={j.body}>
          {weights.length
            ? 'No weigh-ins in this period. Try a longer range.'
            : 'Log your first weight to start your chart.'}
        </Text>
      ) : (
        <>
          <Text style={j.title}>{focus.weightLb.toFixed(1)} lb</Text>
          <Text style={j.body}>
            {new Date(focus.loggedAt).toLocaleString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })}
          </Text>
          {validWeight(startWeight) && (
            <Text style={j.body}>
              {delta > 0 ? '+' : ''}
              {delta.toFixed(1)} lb ({((100 * delta) / startWeight).toFixed(1)}%) from start
            </Text>
          )}
          {points.length > 1 ? (
            <>
              <View
                onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
                onStartShouldSetResponder={() => true}
                onResponderGrant={(e) => scrub(e.nativeEvent.locationX)}
                onResponderMove={(e) => scrub(e.nativeEvent.locationX)}
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel="Weight history"
                accessibilityValue={{
                  text: new Date(focus.loggedAt).toLocaleString() + ', ' + focus.weightLb + ' lb',
                }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={(e) =>
                  setId(
                    points[
                      Math.max(
                        0,
                        Math.min(
                          points.length - 1,
                          points.indexOf(focus) +
                            (e.nativeEvent.actionName === 'increment' ? 1 : -1),
                        ),
                      )
                    ].id,
                  )
                }
              >
                <View pointerEvents="none">
                  <Svg width="100%" height={144} viewBox="0 0 300 130" preserveAspectRatio="none">
                    <Defs>
                      <LinearGradient id="wash" x1="0%" y1="0%" x2="0%" y2="100%">
                        <Stop offset="0%" stopColor="#70BA9F" stopOpacity={0.45} />
                        <Stop offset="100%" stopColor="#70BA9F" stopOpacity={0} />
                      </LinearGradient>
                    </Defs>
                    {[18, 60, 102].map((v) => (
                      <Line key={v} x1={10} x2={290} y1={v} y2={v} stroke="#DAE6DD" />
                    ))}
                    <Polygon points={path + ' ' + x(end) + ',112 10,112'} fill="url(#wash)" />
                    {marks.map((t, i) => (
                      <Circle key={i} cx={x(t)} cy={122} r={4} fill="#B55C27" />
                    ))}
                    <Polyline
                      points={path}
                      stroke={pine}
                      strokeWidth={3}
                      strokeLinejoin="round"
                      fill="none"
                    />
                    {points.length <= 24 &&
                      points.map((p) => (
                        <Circle
                          key={p.id}
                          cx={x(Date.parse(p.loggedAt))}
                          cy={y(p)}
                          r={3}
                          stroke={pine}
                          strokeWidth={2}
                          fill="white"
                        />
                      ))}
                    <Line
                      x1={x(Date.parse(focus.loggedAt))}
                      x2={x(Date.parse(focus.loggedAt))}
                      y1={4}
                      y2={112}
                      stroke={ink}
                      strokeDasharray="3 4"
                    />
                    <Circle
                      cx={x(Date.parse(focus.loggedAt))}
                      cy={y(focus)}
                      r={6}
                      stroke={ink}
                      strokeWidth={2}
                      fill="#FFBF86"
                    />
                  </Svg>
                </View>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                {[start, end].map((t, i) => (
                  <Text key={i} style={j.body}>
                    {new Date(t).toLocaleDateString()}
                  </Text>
                ))}
              </View>
              <Text style={j.body}>Drag to explore · {points.length} entries</Text>
              {!!marks.length && (
                <Text style={{ color: '#994C21' }}>
                  ● Dose logs between weigh-ins · {marks.length}
                </Text>
              )}
            </>
          ) : (
            <Text style={j.body}>Your first point is on the chart. Your next weigh-in in this period will connect the two.</Text>
          )}
        </>
      )}
    </View>
  );
}
