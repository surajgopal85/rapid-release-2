import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { journal as j } from './JournalDesign';
import { insights } from '../lib/insights';
import type { CheckIn } from '../store/checkins';
import type { WeightEntry } from '../store/weights';
const units = {
  waterMl: 'mL water',
  proteinG: 'g protein',
  sleepHours: 'h sleep',
  mood: '/ 5 mood',
};
export default function JournalReview({
  entries,
  weights,
  maintain,
  edit,
}: {
  entries: CheckIn[];
  weights: WeightEntry[];
  maintain: boolean;
  edit: (e: CheckIn) => void;
}) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(false);
  const query = search.trim().toLowerCase();
  const matches = entries.filter((e) =>
    [e.notes, e.day, ...e.symptoms].some((v) => v.toLowerCase().includes(query)),
  );
  const { means, range, count } = insights(entries, weights);
  return (
    <>
      <View style={j.card}>
        <Text style={j.label}>PAST 7 DAYS · DAILY AVERAGES</Text>
        {means.every((m) => !m.count) && (
          <Text style={j.body}>Log water, protein, sleep or mood to see your averages here.</Text>
        )}
        {means
          .filter((m) => m.count)
          .map((m) => (
            <View key={m.key} style={[j.row, { justifyContent: 'space-between' }]}>
              <Text style={j.heading}>
                {m.mean} {units[m.key]}
              </Text>
              <Text style={j.body}>{m.count} of 7 days</Text>
            </View>
          ))}
        <Text style={j.body}>Only days with a value count toward each average.</Text>
        {maintain && (
          <>
            <Text style={j.label}>MAINTENANCE · PAST 30 DAYS</Text>
            <Text style={j.heading}>
              {range ? range.join(' – ') + ' lb' : 'Your recorded range'}
            </Text>
            <Text style={j.body}>
              {range
                ? count + ' weigh-ins · lowest to highest recorded weight'
                : 'Add two weigh-ins to see your range.'}
            </Text>
          </>
        )}
      </View>
      <View style={j.card}>
        <Text style={j.heading}>Find a check-in</Text>
        <TextInput
          accessibilityLabel="Search notes, dates or symptoms"
          placeholder="Notes, dates or symptoms"
          style={[j.body, { borderBottomWidth: 1, borderColor: '#D1DFD7', paddingVertical: 12 }]}
          value={search}
          onChangeText={(v) => {
            setSearch(v);
            setExpanded(false);
          }}
        />
        {!matches.length && <Text style={j.body}>No matching check-ins.</Text>}
        {matches.slice(0, expanded ? undefined : 3).map((e) => (
          <Pressable
            key={e.day}
            accessibilityRole="button"
            onPress={() => edit(e)}
            style={{ gap: 6, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: '#DBD5EA', backgroundColor: '#F6F4FB' }}
          >
            <View style={[j.row,{justifyContent:'space-between'}]}>
              <Text style={j.link}>{e.day}</Text><Text style={j.link}>Edit →</Text>
            </View>
            <Text numberOfLines={3} style={j.body}>
              {[e.symptoms.join(', '), e.notes].filter(Boolean).join(' · ') ||
                'View daily measurements'}
            </Text>
          </Pressable>
        ))}
        {matches.length > 3 && (
          <Pressable onPress={() => setExpanded(!expanded)}>
            <Text style={j.link}>{expanded ? 'Show fewer' : 'View all ' + matches.length}</Text>
          </Pressable>
        )}
      </View>
    </>
  );
}
