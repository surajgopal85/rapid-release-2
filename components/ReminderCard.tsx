import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  readSchedule,
  cancelJournalReminder,
  reminderIsScheduled,
  setJournalReminder,
} from '../lib/reminders';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export default function ReminderCard() {
  const [scheduled, setScheduled] = useState(false);
  const [time, setTime] = useState('09:00');
  const [day, setDay] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  useEffect(() => {
    let live = true;
    setBusy(true);
    void readSchedule()
      .then((r) => {
        if (!live || !r) return;
        setScheduled(true);
        if (r.time) {
          setTime(r.time);
          setDay(r.day);
        } else setMessage('Existing time unavailable. Choose a new time to replace it.');
      })
      .catch(() => setMessage('Could not check reminder status.'))
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, []);
  if (Platform.OS !== 'ios') return null;
  const run = async (enable: boolean) => {
    if (lock.current) return;
    const m = /^(\d{2}):(\d{2})$/.exec(time.trim());
    if (enable && (!m || Number(m[1]) > 23 || Number(m[2]) > 59)) {
      setMessage('Enter a valid time using HH:mm.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setMessage('');
    try {
      if (enable && m) await setJournalReminder(Number(m[1]), Number(m[2]), day);
      else await cancelJournalReminder();
      setScheduled(enable);
      setMessage(enable ? 'Reminder scheduled.' : 'Reminder turned off.');
    } catch {
      setMessage('Could not update reminder. Check notification permissions in iOS Settings.');
      try {
        setScheduled(await reminderIsScheduled());
      } catch {}
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return (
    <View style={s.card}>
      <Text style={s.label}>YOUR ROUTINE</Text>
      <Text style={s.title}>Journal reminders</Text>
      <Text style={s.body}>
        {scheduled ? 'A reminder is scheduled.' : 'No reminder scheduled.'} Choose a time to review
        or log your records. This does not tell you when to take medication.
      </Text>
      <Text style={s.body}>Lock-screen text does not include health details.</Text>
      <View style={s.row}>
        {['Daily', ...DAYS].map((d, i) => (
          <Pressable
            key={d}
            disabled={busy}
            accessibilityRole="button"
            accessibilityState={{ selected: day === (i || null) }}
            style={[s.chip, day === (i || null) && s.active]}
            onPress={() => setDay(i || null)}
          >
            <Text>{d}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.label}>LOCAL TIME · 24 HOUR</Text>
      <TextInput
        accessibilityLabel="Reminder time in 24-hour HH:mm format"
        value={time}
        onChangeText={setTime}
        editable={!busy}
        style={s.input}
        placeholder="09:00"
      />
      <Pressable
        disabled={busy}
        onPress={() => {
          void run(true);
        }}
        style={s.button}
      >
        <Text style={s.white}>
          {busy ? 'Working…' : scheduled ? 'Replace reminder' : 'Set reminder'}
        </Text>
      </Pressable>
      {scheduled && (
        <Pressable
          disabled={busy}
          onPress={() => {
            void run(false);
          }}
        >
          <Text style={s.body}>Turn reminder off</Text>
        </Pressable>
      )}
      {!!message && <Text style={s.body}>{message}</Text>}
    </View>
  );
}
const s = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E2E8DF',
  },
  label: { color: '#46645A', fontSize: 11, letterSpacing: 1.4, fontWeight: '700' },
  title: { fontSize: 20, fontWeight: '700', color: '#173D32' },
  body: { color: '#53645C', lineHeight: 20 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { padding: 10, borderRadius: 12, borderWidth: 1, borderColor: '#BCCBC2' },
  active: { backgroundColor: '#DCE9DE' },
  input: { padding: 12, borderWidth: 1, borderColor: '#BCCBC2', borderRadius: 12 },
  button: { backgroundColor: '#176B55', padding: 14, borderRadius: 14 },
  white: { color: 'white', fontWeight: '700', textAlign: 'center' },
});
