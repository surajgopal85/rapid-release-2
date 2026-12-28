import { useState } from 'react';
import { View, Pressable, Text } from 'react-native';
import { Landscape } from './Dashboard';
import { journal as j, pine } from './JournalDesign';
import { weeklyReview } from '../lib/progress';

export default function WeekStory({ entries }: { entries: Parameters<typeof weeklyReview> }) {
  const [index, setIndex] = useState(0);
  const r = weeklyReview(...entries);
  const scores = entries[2]
    .filter((c) => c.day >= r.from && c.day <= r.to && c.energy !== null)
    .sort((a, b) => a.day.localeCompare(b.day));
  const pages = [
    [
      'Your week',
      r.doseCount +
        ' dose logs · ' +
        r.weightCount +
        ' weigh-ins · ' +
        r.checkinCount +
        ' check-in days',
    ],
    [
      'Weight',
      r.weightChange === null
        ? 'Two weigh-ins this week will show a change.'
        : (r.weightChange > 0 ? '+' : '') +
          r.weightChange.toFixed(1) +
          ' lb between the first and last weigh-ins this week.',
    ],
    [
      'How you felt',
      scores.length
        ? 'Energy, in order logged (out of 5) · ' + scores.map((c) => c.energy).join(' → ')
        : 'No energy ratings recorded this week.',
    ],
    [
      'Symptoms',
      r.symptoms.length
        ? r.symptoms
            .map(([name, n]) => name + ' · ' + n + ' ' + (n === 1 ? 'day' : 'days'))
            .join('\n')
        : 'No symptoms logged this week. Missing entries are unknown.',
    ],
  ];
  return (
    <View style={{ gap: 10 }}>
      <Landscape
        key={index}
        label={'LAST 7 DAYS    /    ' + (index + 1) + ' OF ' + pages.length}
        title={pages[index][0]}
        detail={pages[index][1]}
      >
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {pages.map((page, i) => (
            <View
              key={page[0]}
              style={{
                flex: 1,
                height: 3,
                borderRadius: 2,
                backgroundColor: i === index ? '#FFBF86' : '#FFFFFF55',
              }}
            />
          ))}
        </View>
      </Landscape>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Pressable
          accessibilityRole="button"
          disabled={!index}
          onPress={() => setIndex(index - 1)}
          style={{ minHeight: 44, padding: 10, opacity: index ? 1 : 0.4 }}
        >
          <Text style={j.link}>Previous</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setIndex((index + 1) % pages.length)}
          style={{ minHeight: 44, padding: 10 }}
        >
          <Text style={[j.link, { color: pine }]}>
            {index === pages.length - 1 ? 'Start over' : 'Next →'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
