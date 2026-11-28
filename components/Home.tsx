import { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { loadProfile, type Profile } from '../store/profile';
import { loadDoses, logDose, type Dose } from '../store/doses';
import { loadWeights, logWeight, type WeightEntry as WeightRow } from '../store/weights';
import LevelCurve from './LevelCurve';
import WeightEntrySheet from './WeightEntry';

export default function Home() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [doses, setDoses] = useState<Dose[]>([]);
  const [weights, setWeights] = useState<WeightRow[]>([]);
  const [showWeightEntry, setShowWeightEntry] = useState(false);

  const refresh = useCallback(async () => {
    setProfile(await loadProfile());
    setDoses(await loadDoses());
    setWeights(await loadWeights());
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  if (!profile) {
    return (
      <View style={styles.container}>
        <Text style={styles.body}>Loading your plan…</Text>
      </View>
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
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Your plan</Text>
      <Text style={styles.body}>
        {profile.brand} ({profile.medication}) · {profile.doseMg} mg ·{' '}
        {profile.form === 'Daily pill' ? 'every day' : `every ${profile.scheduleDay}`}
      </Text>
      <Text style={styles.body}>
        Starting weight: {profile.startWeightLb} lb · Goal: {profile.goal}
      </Text>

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

      <Text style={styles.title}>Weight</Text>
      {weights[0] ? (
        <Text style={styles.body}>
          Now: {weights[0].weightLb} lb ·{' '}
          {(weights[0].weightLb - profile.startWeightLb).toFixed(1)} lb from start ({profile.startWeightLb} lb)
        </Text>
      ) : (
        <Text style={styles.body}>No weigh-ins yet — log your first below.</Text>
      )}
      <Pressable style={styles.button} onPress={() => setShowWeightEntry(true)}>
        <Text style={styles.buttonText}>Log weight</Text>
      </Pressable>
      {weights.slice(0, 5).map((w) => (
        <Text key={w.id} style={styles.row}>
          {w.weightLb} lb — {new Date(w.loggedAt).toLocaleDateString()}
        </Text>
      ))}

      <WeightEntrySheet
        visible={showWeightEntry}
        onClose={() => setShowWeightEntry(false)}
        onSave={async (w) => {
          await logWeight(w);
          setShowWeightEntry(false);
          refresh();
        }}
      />
    </ScrollView>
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
