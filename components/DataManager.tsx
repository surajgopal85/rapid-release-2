import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { type Profile, saveProfile } from '../store/profile';
import { type Dose, logDose, updateDose, deleteDose } from '../store/doses';
import { type WeightEntry, logWeight, updateWeight, deleteWeight } from '../store/weights';
import { deleteLocalData, exportHistory } from '../store/data';
import { INJECTION_SITES, supportsSite } from '../lib/injectionSites';
import { parsePositiveDecimal, parseWeight } from '../lib/validation';
import {
  brandsFor,
  DAYS,
  FORMS,
  GOALS,
  MEDICATIONS,
  localDateTime,
  parseLocalDateTime,
} from '../lib/records';

type Props = {
  initialWeight?: WeightEntry;
  startInPlan?: boolean;
  profile: Profile;
  doses: Dose[];
  weights: WeightEntry[];
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onReset: () => void;
};
type Mode = 'list' | 'dose' | 'weight' | 'plan' | 'reset';
const UNKNOWN = 'Unknown (legacy)';

export default function DataManager({
  initialWeight,
  startInPlan,
  profile,
  doses,
  weights,
  onClose,
  onRefresh,
  onReset,
}: Props) {
  const [mode, setMode] = useState<Mode>(initialWeight ? 'weight' : startInPlan ? 'plan' : 'list');
  const [id, setId] = useState<number | null>(initialWeight?.id ?? null);
  const [value, setValue] = useState(initialWeight ? String(initialWeight.weightLb) : startInPlan ? String(profile.doseMg) : '');
  const [time, setTime] = useState(initialWeight ? localDateTime(initialWeight.loggedAt) : '');
  const [originalTime, setOriginalTime] = useState(initialWeight?.loggedAt ?? '');
  const [medication, setMedication] = useState(profile.medication);
  const [form, setForm] = useState(profile.form);
  const [brand, setBrand] = useState(profile.brand);
  const [site, setSite] = useState<string | null>(null);
  const [day, setDay] = useState(profile.scheduleDay === 'Daily' ? '' : profile.scheduleDay);
  const [goal, setGoal] = useState(profile.goal);
  const [startWeight, setStartWeight] = useState(String(profile.startWeightLb));
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const list = () => {
    if (!lock.current) {
      setMode('list');
      setError('');
      setDeleteConfirm(false);
    }
  };
  const close = () => {
    if (!lock.current) onClose();
  };
  const begin = (kind: 'dose' | 'weight', row?: Dose | WeightEntry) => {
    setError('');
    setDeleteConfirm(false);
    setId(row?.id ?? null);
    const dose = row && 'doseMg' in row ? row : undefined;
    const weight = row && 'weightLb' in row ? row : undefined;
    const timestamp = dose?.takenAt ?? weight?.loggedAt ?? new Date().toISOString();
    setOriginalTime(timestamp);
    setTime(localDateTime(timestamp));
    setValue(String(kind === 'dose' ? (dose?.doseMg ?? profile.doseMg) : (weight?.weightLb ?? '')));
    setMedication(dose ? (dose.medication ?? UNKNOWN) : profile.medication);
    setForm(dose ? (dose.form ?? UNKNOWN) : profile.form);
    setBrand(dose ? (dose.brand ?? UNKNOWN) : profile.brand);
    setSite(dose?.site ?? null);
    setMode(kind);
  };
  const plan = () => {
    setError('');
    setMedication(profile.medication);
    setForm(profile.form);
    setBrand(profile.brand);
    setDay(profile.scheduleDay === 'Daily' ? '' : profile.scheduleDay);
    setGoal(profile.goal);
    setValue(String(profile.doseMg));
    setStartWeight(String(profile.startWeightLb));
    setMode('plan');
  };
  const run = async (work: () => Promise<void>, refresh = true) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      setNotice('');
      await work();
      if (refresh) {
        setMode('list');
        setDeleteConfirm(false);
        try {
          await onRefresh();
          setNotice(deleteConfirm ? 'Record deleted' : mode === 'plan' ? 'Plan saved' : 'Record saved');
        } catch {
          setError(
            'Saved, but history could not refresh. Close and reopen the app before making more changes.',
          );
        }
      }
    } catch (err) {
      setError(
        err instanceof Error && err.message === 'Duplicate weight'
          ? 'That weight is already recorded within a minute of this time.'
          : 'Action could not be completed. Check your records before retrying.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const brands = brandsFor(medication);
  const needsBrand = (mode === 'plan' || mode === 'dose') &&
    !brands.includes(brand) && !(mode === 'dose' && medication === UNKNOWN && brand === UNKNOWN);
  const save = () => {
    if (needsBrand) {
      setError('Choose a matching brand or source.');
      return;
    }
    if (mode === 'weight' && parseWeight(value) === null) {
      setError('Enter a weight above zero and up to 2,000 lb.');
      return;
    }
    const number = parsePositiveDecimal(value);
    if (number === null) {
      setError('Enter a valid positive number.');
      return;
    }
    if (mode === 'plan') {
      const weight = parseWeight(startWeight);
      if (weight === null || (form !== 'Daily pill' && !DAYS.includes(day))) {
        setError('Check starting weight and schedule.');
        return;
      }
      void run(() =>
        saveProfile({
          medication,
          form,
          brand,
          doseMg: number,
          scheduleDay: form === 'Daily pill' ? 'Daily' : day,
          startWeightLb: weight,
          goal,
        }),
      );
      return;
    }
    const timestamp =
      time === localDateTime(originalTime) &&
      Number.isFinite(Date.parse(originalTime)) &&
      Date.parse(originalTime) <= Date.now()
        ? originalTime
        : parseLocalDateTime(time);
    if (!timestamp) {
      setError('Enter a valid past or current local date and time (YYYY-MM-DD HH:mm).');
      return;
    }
    if (mode === 'dose') {
      const unknown = [medication, form, brand].filter((x) => x === UNKNOWN).length;
      if (unknown !== 0 && (unknown !== 3 || id === null)) {
        setError('Choose all three medication fields, or leave all unknown for a legacy dose.');
        return;
      }
      const input = {
        doseMg: number,
        takenAt: timestamp,
        medication: unknown ? null : medication,
        form: unknown ? null : form,
        brand: unknown ? null : brand,
        site: unknown || !supportsSite(form) ? null : site,
      };
      void run(async () => {
        if (id === null) await logDose(input);
        else await updateDose(id, input);
      });
    } else if (mode === 'weight') {
      void run(async () => {
        if (id === null) await logWeight(number, timestamp);
        else await updateWeight(id, number, timestamp);
      });
    }
  };

  const field = (label: string, text: string, change: (v: string) => void, numeric = false) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={styles.input}
        value={text}
        onChangeText={change}
        editable={!busy}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        autoCapitalize="none"
      />
    </View>
  );
  const choices = (
    label: string,
    options: string[],
    selected: string,
    change: (v: string) => void,
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {options.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: option === selected }}
            disabled={busy}
            onPress={() => change(option)}
            style={[styles.chip, option === selected && styles.selected]}
          >
            <Text style={option === selected ? styles.buttonText : styles.label}>{option}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
  const legacy = mode === 'dose' && id !== null && doses.some((d) => d.id === id && !d.medication);
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <ScrollView key={mode} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>
          {mode === 'list'
            ? 'History & settings'
            : mode === 'plan'
              ? 'Edit recorded plan'
              : mode === 'reset'
                ? 'Delete local data'
                : mode === 'dose'
                  ? 'Dose record'
                  : 'Weight record'}
        </Text>
        {!!error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
        {mode === 'list' && !!notice && <Text accessibilityLiveRegion="polite" style={styles.label}>✓ {notice}</Text>}
        {mode === 'list' && (
          <>
            {<SheetAction busy={busy} label={'Edit medication plan'} onPress={plan} />}
            {<SheetAction busy={busy} label={'Add past dose'} onPress={() => begin('dose')} />}
            {
              <SheetAction
                busy={busy}
                label={'Add past weigh-in'}
                onPress={() => begin('weight')}
              />
            }
            <Text style={styles.heading}>Dose history ({doses.length})</Text>
            {!doses.length && <Text>No records yet.</Text>}
            {doses.map((d) => (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                key={d.id}
                style={styles.record}
                onPress={() => begin('dose', d)}
              >
                <Text style={styles.label}>
                  {d.doseMg} mg · {d.brand ?? 'Medication unknown'}
                  {d.site ? ' · ' + d.site : ''}
                </Text>
                <Text>{new Date(d.takenAt).toLocaleString()} · Edit</Text>
              </Pressable>
            ))}
            <Text style={styles.heading}>Weight history ({weights.length})</Text>
            {!weights.length && <Text>No records yet.</Text>}
            {weights.map((w) => (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                key={w.id}
                style={styles.record}
                onPress={() => begin('weight', w)}
              >
                <Text style={styles.label}>{w.weightLb} lb</Text>
                <Text>{new Date(w.loggedAt).toLocaleString()} · Edit</Text>
              </Pressable>
            ))}
            <Text style={styles.heading}>Your data</Text>
            <Text>
              CSV contains sensitive health records. Choose a trusted destination; copies shared
              outside this app are not controlled by the app.
            </Text>
            {
              <SheetAction
                busy={busy}
                label={'Export CSV'}
                onPress={() => {
                  void run(exportHistory, false);
                }}
              />
            }
            {
              <SheetAction
                busy={busy}
                label={'Delete all local health data'}
                onPress={() => {
                  setError('');
                  setMode('reset');
                }}
                danger={true}
              />
            }
            {<SheetAction busy={busy} label={'Done'} onPress={close} />}
          </>
        )}
        {(mode === 'dose' || mode === 'plan') && (
          <>
            <Text>
              {mode === 'plan'
                ? 'Record your prescribed plan. This does not change earlier dose records.'
                : 'Record only medication already taken. Confirm the historical medication details.'}
            </Text>
            {choices(
              'Medication',
              legacy ? [...MEDICATIONS, UNKNOWN] : MEDICATIONS,
              medication,
              next => {
                setMedication(next);
                if (next !== medication) setBrand(next === UNKNOWN ? UNKNOWN : '');
                setError('');
              },
            )}
            {choices('Formulation', legacy ? [...FORMS, UNKNOWN] : FORMS, form, setForm)}
            {choices('Brand or source', legacy ? [...brands, UNKNOWN] : brands, brand,
              next => { setBrand(next); setError(''); })}
            {needsBrand && <Text style={styles.error}>Choose the brand or source on your prescription for {medication}.</Text>}
            {mode === 'dose' &&
              supportsSite(form) &&
              choices(
                'Recorded injection site (optional)',
                ['Not recorded', ...INJECTION_SITES],
                site ?? 'Not recorded',
                (v) => setSite(v === 'Not recorded' ? null : v),
              )}
          </>
        )}
        {(mode === 'dose' || mode === 'weight' || mode === 'plan') && (
          <>
            {field(mode === 'weight' ? 'Weight (lb)' : 'Recorded dose (mg)', value, setValue, true)}
            {mode === 'plan' ? (
              <>
                {form !== 'Daily pill' && choices('Prescribed schedule day', DAYS, day, setDay)}
                {field('Starting weight (lb)', startWeight, setStartWeight, true)}
                {choices('Goal', GOALS, goal, setGoal)}
              </>
            ) : (
              <>
                {field('Local date and time (YYYY-MM-DD HH:mm)', time, setTime)}
                <Text>
                  Uses your device’s current time zone. Dates in the future are not accepted.
                </Text>
              </>
            )}
            {<SheetAction busy={busy} label={busy ? 'Working…' : 'Save record'} onPress={save} />}
            {id !== null &&
              mode !== 'plan' &&
              (deleteConfirm ? (
                <>
                  <Text>Delete this record permanently?</Text>
                  {
                    <SheetAction
                      busy={busy}
                      label={'Confirm deletion'}
                      onPress={() => {
                        void run(() => (mode === 'dose' ? deleteDose(id) : deleteWeight(id)));
                      }}
                      danger={true}
                    />
                  }
                  {
                    <SheetAction
                      busy={busy}
                      label={'Keep record'}
                      onPress={() => setDeleteConfirm(false)}
                    />
                  }
                </>
              ) : (
                <SheetAction
                  busy={busy}
                  label={'Delete record'}
                  onPress={() => setDeleteConfirm(true)}
                  danger={true}
                />
              ))}
            {<SheetAction busy={busy} label={'Back without saving'} onPress={list} />}
          </>
        )}
        {mode === 'reset' && (
          <>
            <Text>
              This removes your profile, dose, weight and check-in records from this app. Copies in
              backups or other apps may remain. This does not cancel an App Store subscription.
            </Text>
            {
              <SheetAction
                busy={busy}
                label={'Permanently delete local records'}
                onPress={() => {
                  void run(async () => {
                    await deleteLocalData();
                    onReset();
                  }, false);
                }}
                danger={true}
              />
            }
            {<SheetAction busy={busy} label={'Cancel'} onPress={list} />}
          </>
        )}
      </ScrollView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 40, paddingBottom: 48, gap: 14 },
  title: { fontSize: 24, fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '700', marginTop: 8 },
  label: { fontWeight: '600' },
  field: { gap: 6 },
  input: { borderWidth: 1, borderColor: '#aaa', borderRadius: 8, padding: 12, fontSize: 16 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderColor: '#0E7C66', borderRadius: 8, padding: 10 },
  selected: { backgroundColor: '#0E7C66' },
  button: { backgroundColor: '#0E7C66', padding: 12, borderRadius: 8 },
  buttonText: { color: 'white', fontWeight: '600', textAlign: 'center' },
  danger: { backgroundColor: '#B42318' },
  record: { padding: 12, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, gap: 4 },
  error: { color: '#B42318' },
});

function SheetAction({
  busy,
  label,
  onPress,
  danger = false,
}: {
  busy: boolean;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={onPress}
      style={[styles.button, danger && styles.danger, busy && { opacity: 0.5 }]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}
