import { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { loadProfile, type Profile } from '../store/profile';
import { loadDoses, logDose, type Dose } from '../store/doses';
import LevelCurve from './LevelCurve';

export default function Home() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [doses, setDoses] = useState<Dose[]>([]);

  const refresh = useCallback(async () => {
    setProfile(await loadProfile());
    setDoses(await loadDoses());
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  if (!profile) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.body}>Loading your plan…</Text>
      </ScrollView>
    );
  }

  const take = async () => {
    await logDose(profile.doseMg);
    refresh();
  };

  const last = doses[0];
  const lastText = last
    ? `Last dose: ${last.doseMg} mg · ${new Date(last.takenAt).toLocaleString()}`
    : 'No doses logged yet.';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your plan</Text>
      <Text style={styles.body}>
        {profile.brand} ({profile.medication}) · {profile.doseMg} mg ·{' '}
        {profile.form === 'Daily pill' ? 'every day' : `every ${profile.scheduleDay}`}
      </Text>
      <Text style={styles.body}>Starting weight: {profile.startWeightLb} lb · Goal: {profile.goal}</Text>
      <LevelCurve profile={profile} doses={doses} />

      <Pressable style={styles.button} onPress={take}>
        <Text style={styles.buttonText}>Took my dose · {profile.doseMg} mg</Text>
      </Pressable>

      <Text style={styles.body}>{lastText}</Text>
      <Text style={styles.body}>Total doses logged: {doses.length}</Text>

      {doses.slice(0, 5).map((d) => (
        <Text key={d.id} style={styles.row}>
          {d.doseMg} mg — {new Date(d.takenAt).toLocaleString()}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 14, flexGrow: 1, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  body: { color: '#444', fontSize: 15, textAlign: 'center' },
  row: { color: '#666', fontSize: 13, textAlign: 'center' },
  button: { backgroundColor: '#0E7C66', borderRadius: 8, padding: 16 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '700', fontSize: 16 },
});
