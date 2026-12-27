import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ProgressCard from './ProgressCard';
import { Horizon, Masthead, journal as s, ink, pine } from './JournalDesign';

const sample = [185, 183.6, 184, 182.7].map((weightLb, i) => ({
  id: i + 1,
  weightLb,
  loggedAt: new Date(2026, 9, 1 + i * 7, 12).toISOString(),
}));
const tabs = ['Today', 'Progress', 'Journal'] as const;
export default function Preview({
  onSubscribe,
  onArchive,
}: {
  onSubscribe: () => void;
  onArchive?: () => void;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Today');
  const [logged, setLogged] = useState(false);
  const [energy, setEnergy] = useState('');
  const history = [
    ...(logged ? ['Medication logged'] : []),
    ...(energy ? ['Energy · ' + energy] : []),
    'Weight · 182.7 lb',
  ];
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Masthead tag="SAMPLE" />
      <View style={{ gap: 5 }}>
        <Text accessibilityRole="header" style={s.title}>
          Try the journal
        </Text>
        <Text style={s.body}>Explore fictional entries. Nothing here is saved to your records.</Text>
      </View>
      <View style={p.tabs}>
        {tabs.map((t) => (
          <Pressable
            key={t}
            accessibilityRole="tab"
            accessibilityState={{ selected: t === tab }}
            onPress={() => setTab(t)}
            style={[p.choice, t === tab && p.selected]}
          >
            <Text style={[p.text, t === tab && { color: 'white' }]}>{t}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'Today' && (
        <>
          <View style={s.hero}>
            <View style={{ padding: 21, paddingBottom: 0, gap: 13 }}>
              <Text style={[s.label, { color: '#C4E4D2' }]}>MEDICATION / OCT 22</Text>
              <Text
                accessibilityLiveRegion="polite"
                style={[s.heading, { color: 'white', fontSize: 28 }]}
              >
                {logged ? 'Sample dose logged' : 'Your daily record'}
              </Text>
              <Pressable accessibilityRole="button" onPress={() => setLogged(!logged)} style={p.light}>
                <Text style={{ color: ink, fontWeight: '700', fontSize: 16 }}>
                  {logged ? 'Undo sample log' : 'Log a sample dose'}
                </Text>
              </Pressable>
            </View>
            <Horizon />
          </View>
          <View style={s.card}>
            <Text style={s.label}>DAILY CHECK-IN</Text>
            <Text style={s.heading}>How’s your energy?</Text>
            <View style={s.row}>
              {['Low', 'Medium', 'High'].map((m) => (
                <Pressable
                  key={m}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: energy === m }}
                  onPress={() => setEnergy(m)}
                  style={[p.choice, { backgroundColor: '#EBF1E9' }, energy === m && p.selected]}
                >
                  <Text style={[p.text, energy === m && { color: 'white' }]}>{m}</Text>
                </Pressable>
              ))}
            </View>
            {(!!energy || logged) && (
              <Pressable accessibilityRole="button" onPress={() => setTab('Journal')} style={p.link}>
                <Text style={s.link}>See sample history →</Text>
              </Pressable>
            )}
          </View>
        </>
      )}
      {tab === 'Progress' && (
        <>
          <ProgressCard weights={sample} startWeight={185} />
          <Text style={s.body}>These fictional weights don’t represent expected results.</Text>
        </>
      )}
      {tab === 'Journal' && (
        <View style={s.card}>
          <Text style={s.heading}>Sample history</Text>
          {[
            ['Oct 22', ...history],
            ['Oct 19', 'Medication logged'],
            ['Oct 18', 'Energy · Medium'],
            ['Oct 15', 'Weight · 184.0 lb'],
            ['Oct 8', 'Weight · 183.6 lb'],
            ['Oct 1', 'Weight · 185.0 lb'],
          ].map(([date, ...entries]) => (
            <View key={date} style={p.entry}>
              <Text style={[s.label, { width: 64 }]}>{date.toUpperCase()}</Text>
              <View style={{ flex: 1, gap: 5 }}>
                {entries.map((e) => (
                  <Text key={e} style={s.body}>
                    {e}
                  </Text>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
      <Pressable accessibilityRole="button" onPress={onSubscribe} style={s.primary}>
        <Text style={s.white}>See subscription plans</Text>
      </Pressable>
      {onArchive && (
        <Pressable accessibilityRole="button" style={p.link} onPress={onArchive}>
          <Text style={s.link}>View my existing records</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}
const p = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    borderRadius: 18,
    backgroundColor: '#E5EBE2',
    padding: 4,
  },
  choice: {
    flexGrow: 1,
    flexBasis: 76,
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
    borderRadius: 14,
  },
  selected: { backgroundColor: pine },
  text: { fontSize: 15, fontWeight: '600', color: ink },
  light: {
    backgroundColor: '#FFDFBE',
    alignSelf: 'flex-start',
    borderRadius: 14,
    padding: 14,
    minHeight: 48,
  },
  entry: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: '#E7E5DA',
    alignItems: 'baseline',
  },
  link: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
});
