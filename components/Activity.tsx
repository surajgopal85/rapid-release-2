import { Text, View, Pressable } from 'react-native';
import { journal as j, ink, pine } from './JournalDesign';
import { activityWeek } from '../lib/progress';

export default function Activity({
  entries,
  open,
}: {
  entries: Parameters<typeof activityWeek>;
  open: () => void;
}) {
  const week = activityWeek(...entries);
  return (
    <Pressable accessibilityRole="button" onPress={open} style={j.card}>
      <Text style={j.label}>LAST 7 DAYS ↗</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {week.map(({ date, day, weight, dose, check }, i) => {
          const labels = [dose && 'Dose', weight && 'Weight', check && 'Check-in'].filter(Boolean);
          return (
            <View
              key={day}
              accessible
              accessibilityLabel={
                date.toLocaleDateString() + ', ' + (labels.join(', ') || 'No entries')
              }
              style={{ width: '14%', alignItems: 'center', gap: 5 }}
            >
              <Text style={{ color: ink, fontSize: 12 }}>
                {date.toLocaleDateString(undefined, { weekday: 'short' })}
              </Text>
              <View
                style={{
                  borderRadius: 18,
                  backgroundColor: i === 6 ? pine : labels.length ? '#E4EFE3' : 'transparent',
                  padding: 6,
                }}
              >
                <Text style={{ fontWeight: '600', color: i === 6 ? 'white' : ink }}>
                  {date.getDate()}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 3, height: 6 }}>
                {[dose, weight, check].map(
                  (v, k) =>
                    v && (
                      <View
                        key={k}
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: ['#B55C27', pine, '#815F82'][k],
                        }}
                      />
                    ),
                )}
              </View>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {['Dose', 'Weight', 'Check-in'].map((name, i) => (
          <Text key={name} style={{ color: ['#A94F20', pine, '#755175'][i], fontSize: 13 }}>
            ● {name}
          </Text>
        ))}
      </View>
    </Pressable>
  );
}
