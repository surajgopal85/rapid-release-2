import { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { loadProfile, type Profile } from '../store/profile';
import { loadDoses, logDose, type Dose } from '../store/doses';
import { loadWeights, logWeight, type WeightEntry as WeightRow } from '../store/weights';
import { isPositiveFinite } from '../lib/validation';
import LevelCurve from './LevelCurve';
import WeightEntrySheet from './WeightEntry';
import DataManager from './DataManager';

export default function Home({onReset}: {onReset: () => void}) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [doses, setDoses] = useState<Dose[]>([]);
  const [weights, setWeights] = useState<WeightRow[]>([]);
  const [showWeightEntry, setShowWeightEntry] = useState(false);
  const [showData, setShowData] = useState(false);

  const doseLock = useRef(false);
  const [confirmDose, setConfirmDose] = useState(false);
  const [savingDose, setSavingDose] = useState(false);
  const [error, setError] = useState('');
  const [loadingFailed, setLoadingFailed] = useState(false);

  const refresh = useCallback(async () => {
    const nextProfile = await loadProfile();
    const nextDoses = await loadDoses();
    const nextWeights = await loadWeights();
    setProfile(nextProfile);
    setDoses(nextDoses);
    setWeights(nextWeights);
    setLoadingFailed(false);
  }, []);

  useEffect(() => {
    refresh().catch(() => setLoadingFailed(true));
  }, [refresh]);

  if (!profile) {
    return (
      <View style={styles.container}>
        <Text style={styles.body}>{loadingFailed ? 'Could not load your plan.' : 'Loading your plan…'}</Text>
        {loadingFailed && <Pressable style={styles.button} onPress={() => {
          refresh().catch(() => setLoadingFailed(true));
        }}><Text style={styles.buttonText}>Retry</Text></Pressable>}
      </View>
    );
  }

  const take = async () => {
    if (doseLock.current || !confirmDose) return;
    if (!isPositiveFinite(profile.doseMg)) {
      setError('Your saved dose is invalid. No dose was logged.');
      setConfirmDose(false);
      return;
    }
    doseLock.current = true;
    setSavingDose(true);
    setError('');
    try {
      await logDose({doseMg:profile.doseMg,takenAt:new Date().toISOString(),medication:profile.medication,form:profile.form,brand:profile.brand});
      setConfirmDose(false);
      try {
        await refresh();
      } catch {
        setError('Dose saved, but the history could not refresh. Reopen the app before logging again.');
      }
    } catch {
      setError('Could not save the dose. Please check your history before retrying.');
      setConfirmDose(false);
    } finally {
      doseLock.current = false;
      setSavingDose(false);
    }
  };

  const last = doses[0];
  const lastText = last
    ? `Last dose: ${last.doseMg} mg · ${last.brand ?? 'Medication unknown'} · ${new Date(last.takenAt).toLocaleString()}`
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

      {/* Production release requires independent clinical and policy review. */}
      {__DEV__ && <LevelCurve profile={profile} />}

      {confirmDose ? (
        <View style={{ gap: 8 }}>
          <Text style={styles.body}>Record a dose of {profile.doseMg} mg you have already taken?</Text>
          <Pressable style={styles.button} onPress={take} disabled={savingDose}>
            <Text style={styles.buttonText}>{savingDose ? 'Saving…' : 'Confirm dose log'}</Text>
          </Pressable>
          <Pressable disabled={savingDose} onPress={() => setConfirmDose(false)}>
            <Text style={styles.body}>Cancel</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable style={styles.button} onPress={() => setConfirmDose(true)} disabled={savingDose}>
          <Text style={styles.buttonText}>Took my dose · {profile.doseMg} mg</Text>
        </Pressable>
      )}
      {!!error && <Text style={styles.error}>{error}</Text>}

      <Text style={styles.body}>{lastText}</Text>
      <Text style={styles.body}>Total doses logged: {doses.length}</Text>
      {doses.slice(0, 5).map((d) => (
        <Text key={d.id} style={styles.row}>
          {d.doseMg} mg · {d.brand ?? 'Medication unknown'} — {new Date(d.takenAt).toLocaleString()}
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

      <Pressable style={styles.button} disabled={savingDose || confirmDose || showWeightEntry} onPress={() => setShowData(true)}>
        <Text style={styles.buttonText}>History &amp; settings</Text>
      </Pressable>
      {showData && <DataManager profile={profile} doses={doses} weights={weights} onClose={() => setShowData(false)} onRefresh={refresh} onReset={onReset} />}
      <WeightEntrySheet
        visible={showWeightEntry}
        onClose={() => setShowWeightEntry(false)}
        onSave={async (w) => {
          await logWeight(w);
          setShowWeightEntry(false);
          try {
            await refresh();
          } catch {
            setError('Weight saved, but the history could not refresh. Reopen the app to view it.');
          }
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 14, flexGrow: 1, justifyContent: 'center' },
  error: { color: '#B42318', textAlign: 'center' },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  body: { color: '#444', fontSize: 15, textAlign: 'center' },
  row: { color: '#666', fontSize: 13, textAlign: 'center' },
  button: { backgroundColor: '#0E7C66', borderRadius: 8, padding: 16 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '700', fontSize: 16 },
});
