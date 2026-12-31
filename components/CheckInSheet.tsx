import { journal as j } from './JournalDesign';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { type CheckIn, SYMPTOMS, localDay, saveCheckIn, deleteCheckIn } from '../store/checkins';

export default function CheckInSheet({
  entry,
  onClose,
  onRefresh,
}: {
  entry?: CheckIn;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}) {
  const [day] = useState(entry?.day ?? localDay());
  const [appetite, setAppetite] = useState<number | null>(entry?.appetite ?? null);
  const [mood, setMood] = useState<number | null>(entry?.mood ?? null);
  const [energy, setEnergy] = useState<number | null>(entry?.energy ?? null);
  const [symptoms, setSymptoms] = useState<string[]>(entry?.symptoms ?? []);
  const [notes, setNotes] = useState(entry?.notes ?? '');
  const [values, setValues] = useState(
    [
      entry?.waterMl,
      entry?.proteinG,
      entry?.waistCm,
      entry?.fiberG,
      entry?.calories,
      entry?.sleepHours,
    ].map((v) => String(v ?? '')),
  );
  const filled = values.filter(v => v.trim() !== '').length;
  const [expanded, setExpanded] = useState(filled > 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const lock = useRef(false);
  const run = async (work: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
      try {
        await onRefresh();
      } catch {
        setError('Saved, but the dashboard could not refresh. Reopen the app.');
        return;
      }
      onClose();
    } catch {
      setError('Could not complete the action. Enter at least one check-in detail and try again.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const save = () => {
    const [waterMl, proteinG, waistCm, fiberG, calories, sleepHours] = values.map((v) =>
      !v.trim()
        ? null
        : /^\d+(?:[.,]\d+)?$/.test(v.trim())
          ? Number(v.trim().replace(',', '.'))
          : NaN,
    );
    if (
      [waterMl, proteinG, waistCm, fiberG, calories, sleepHours].some(
        (n) => n !== null && !Number.isFinite(n),
      ) ||
      waistCm === 0 ||
      (sleepHours ?? 0) > 24
    ) {
      setExpanded(true);
      setError('Use numbers only, a positive waist measurement and up to 24 hours of sleep.');
      return;
    }
    void run(() =>
      saveCheckIn({
        day,
        recordedAt: new Date().toISOString(),
        appetite,
        energy,
        symptoms,
        notes,
        waterMl,
        proteinG,
        waistCm,
        fiberG,
        calories,
        sleepHours,
        mood,
      }),
    );
  };
  const score = (label: string, value: number | null, change: (v: number | null) => void) => (
    <View style={s.group}>
      <Text style={s.label}>{label}</Text>
      <Text style={s.muted}>1 = low · 5 = high · optional</Text>
      <View style={s.options}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={label + ' ' + n}
            accessibilityState={{ selected: value === n }}
            onPress={() => change(value === n ? null : n)}
            style={[s.chip, value === n && s.selected]}
          >
            <Text style={value === n ? s.white : s.label}>{n}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => {
        if (!lock.current) onClose();
      }}
    >
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={j.page}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.eyebrow}>DAILY JOURNAL · {day}</Text>
        <Text style={j.heading}>How are you feeling?</Text>
        <Text style={s.muted}>
          Record what you notice. These entries are observations, not medical assessments.
        </Text>
        {score('Appetite', appetite, setAppetite)}
        {score('Energy', energy, setEnergy)}
        {score('Mood', mood, setMood)}
        <Text style={s.label}>Symptoms you noticed</Text>
        <View style={s.options}>
          {SYMPTOMS.map((symptom) => (
            <Pressable
              key={symptom}
              disabled={busy}
              accessibilityRole="button"
              accessibilityState={{ selected: symptoms.includes(symptom) }}
              onPress={() =>
                setSymptoms((old) =>
                  old.includes(symptom) ? old.filter((x) => x !== symptom) : [...old, symptom],
                )
              }
              style={[s.chip, symptoms.includes(symptom) && s.selected]}
            >
              <Text style={symptoms.includes(symptom) ? s.white : s.label}>{symptom}</Text>
            </Pressable>
          ))}
        </View>
        <View style={j.card}>
          <Pressable accessibilityRole="button" accessibilityState={{expanded}}
            disabled={busy} onPress={() => setExpanded(!expanded)}
            style={{gap:6,minHeight:48}}>
            <Text style={j.heading}>Daily totals & measurements</Text>
            <Text style={j.link}>{expanded ? '− Hide details' : '+ Add details'} · {filled ? filled + ' of 6 entered' : 'Optional'}</Text>
          </Pressable>
          {expanded && <>
          <Text style={j.body}>
            Optional · Enter the full day’s totals. Leave unknown values blank.
          </Text>
          {[
            'Water (mL)',
            'Protein (g)',
            'Waist (cm)',
            'Fiber (g)',
            'Food energy (kcal)',
            'Sleep (hours)',
          ].map((name, i) => (
            <View key={name} style={s.group}>
              <Text style={s.label}>{name}</Text>
              <TextInput
                accessibilityLabel={name}
                keyboardType="decimal-pad"
                maxLength={12}
                editable={!busy}
                placeholder="—"
                value={values[i]}
                onChangeText={(text) => setValues((old) => old.map((v, k) => (k === i ? text : v)))}
                style={[s.input, { minHeight: 46 }]}
              />
              {i < 2 && (
                <View style={j.row}>
                  {(i === 0 ? [150, 250, 500] : [5, 10, 20]).map((amount) => (
                    <Pressable
                      key={amount}
                      accessibilityRole="button"
                      disabled={busy}
                      style={s.chip}
                      onPress={() =>
                        setValues((old) =>
                          old.map((v, k) =>
                            k !== i || !/^([0-9]+([.,][0-9]+)?)?$/.test(v.trim())
                              ? v
                              : String(
                                  Math.round((Number(v.replace(',', '.')) + amount) * 100) / 100,
                                ),
                          ),
                        )
                      }
                    >
                      <Text style={j.link}>
                        +{amount} {i ? 'g' : 'mL'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          ))}
          </>}
        </View>
        <Text style={s.label}>Notes (optional)</Text>
        <TextInput
          style={s.input}
          accessibilityLabel="Notes"
          multiline
          maxLength={1000}
          editable={!busy}
          value={notes}
          onChangeText={setNotes}
          placeholder="Anything you want to remember"
        />
        {!!error && (
          <Text accessibilityRole="alert" style={s.error}>
            {error}
          </Text>
        )}
        <Pressable disabled={busy} style={s.primary} onPress={save}>
          <Text style={s.white}>{busy ? 'Working…' : 'Save check-in'}</Text>
        </Pressable>
        {entry && (
          <Pressable
            disabled={busy}
            onPress={() => {
              if (confirmDelete) {
                void run(() => deleteCheckIn(day));
              } else setConfirmDelete(true);
            }}
          >
            <Text style={s.error}>
              {confirmDelete ? 'Confirm permanent deletion' : 'Delete check-in'}
            </Text>
          </Pressable>
        )}
        <Pressable disabled={busy} onPress={onClose}>
          <Text style={s.muted}>Close without saving</Text>
        </Pressable>
      </ScrollView>
    </Modal>
  );
}
const s = StyleSheet.create({
  container: { padding: 24, paddingTop: 48, gap: 16, backgroundColor: '#F5F6F0', flexGrow: 1 },
  eyebrow: { fontSize: 11, letterSpacing: 1.5, color: '#46645A', fontWeight: '700' },
  title: { fontSize: 30, color: '#173D32', fontWeight: '700' },
  muted: { color: '#53645C', lineHeight: 20 },
  group: { gap: 6 },
  label: { fontSize: 15, color: '#173D32', fontWeight: '600' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    padding: 12,
    minWidth: 44,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#BCCBC2',
    borderRadius: 14,
    backgroundColor: 'white',
  },
  selected: { backgroundColor: '#176B55', borderColor: '#176B55' },
  white: { color: 'white', fontWeight: '700', textAlign: 'center' },
  input: {
    minHeight: 96,
    borderWidth: 1,
    borderColor: '#BCCBC2',
    borderRadius: 14,
    padding: 12,
    backgroundColor: 'white',
    textAlignVertical: 'top',
  },
  primary: { padding: 16, borderRadius: 16, backgroundColor: '#176B55' },
  error: { color: '#A12822' },
});
