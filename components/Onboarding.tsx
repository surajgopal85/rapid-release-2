import { Masthead, journal, ink } from './JournalDesign';
import { useRef, useState } from 'react';
import { ScrollView, View, Text, Pressable, TextInput, StyleSheet } from 'react-native';
import { saveProfile } from '../store/profile';
import { parsePositiveDecimal, parseWeight } from '../lib/validation';

import { MEDICATIONS as MEDS, FORMS, brandsFor, DAYS, GOALS } from '../lib/records';

export default function Onboarding({ onComplete }: { onComplete?: () => void }) {
  const [step, setStep] = useState(0);
  const [medication, setMedication] = useState('');
  const [form, setForm] = useState('');
  const [brand, setBrand] = useState('');
  const [dose, setDose] = useState('');
  const [day, setDay] = useState('');
  const [weight, setWeight] = useState('');
  const [goal, setGoal] = useState('');

  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const chips = (options: string[], pick: (v: string) => void) =>
    options.map((o) => (
      <Pressable
        accessibilityRole="button"
        key={o}
        style={styles.option}
        onPress={() => {
          if (step === 3 && parsePositiveDecimal(dose) === null) {
            setError('Enter a valid positive dose in mg.');
            return;
          }
          setError('');
          pick(o);
          setStep(step + 1);
        }}
      >
        <Text style={styles.optionText}>{o}</Text>
      </Pressable>
    ));

  // Step 6 finished -> summary screen
  if (step >= 6) {
    const scheduleDay = form === 'Daily pill' ? 'Daily' : day;
    const finish = async () => {
      if (savingRef.current) return;
      const doseMg = parsePositiveDecimal(dose);
      const startWeightLb = parseWeight(weight);
      if (doseMg === null || startWeightLb === null) {
        setError('Please check your dose and starting weight.');
        setStep(doseMg === null ? 3 : 4);
        return;
      }
      savingRef.current = true;
      setSaving(true);
      setError('');
      try {
        await saveProfile({ medication, form, brand, doseMg, scheduleDay, startWeightLb, goal });
        onComplete?.();
      } catch {
        setError('Could not save your plan. Please try again.');
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    };
    return (
      <ScrollView
        key={step}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.container}
      >
        <Masthead tag="SETUP" />
        {step > 0 && (
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            style={{ paddingVertical: 13 }}
            onPress={() => {
              setError('');
              setStep(step - 1);
            }}
          >
            <Text style={journal.link}>‹ Back</Text>
          </Pressable>
        )}
        <Text style={styles.title}>Your plan</Text>
        <Text style={styles.body}>
          {brand} ({medication}), {dose} mg —{' '}
          {form === 'Daily pill' ? 'every day' : `every ${scheduleDay}`}. Starting weight {weight} lb.
        </Text>
        <Text style={styles.fine}>
          Record your prescribed plan. This app does not recommend medication doses or changes.
        </Text>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Pressable style={styles.button} onPress={finish} disabled={saving}>
          <Text style={styles.buttonText}>{saving ? 'Saving…' : 'Open my journal'}</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      key={step}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={styles.container}
    >
      <Masthead tag="SETUP" />
      {step > 0 && (
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          style={{ paddingVertical: 13 }}
          onPress={() => {
            setError('');
            setStep(step - 1);
          }}
        >
          <Text style={journal.link}>‹ Back</Text>
        </Pressable>
      )}
      <View style={{ flexDirection: 'row', gap: 5 }}>
        {Array.from({ length: 6 }, (_, i) => (
          <View
            key={i}
            style={{ height: 5, flex: 1, borderRadius: 4, backgroundColor: i <= step ? ink : '#DDE4DA' }}
          />
        ))}
      </View>
      <Text style={styles.progress}>Step {step + 1} of 6</Text>

      {step === 0 && (
        <>
          <Text style={styles.title}>Which medication are you on?</Text>
          <Text style={[journal.body, {marginBottom:16}]}>
            Use the name on your prescription. Your plan sets up your journal. You can change it later.
          </Text>
          {chips(MEDS, value => { setMedication(value); setBrand(''); })}
        </>
      )}

      {step === 1 && (
        <>
          <Text style={styles.title}>How do you take it?</Text>
          {chips(FORMS, setForm)}
        </>
      )}

      {step === 2 && (
        <>
          <Text style={styles.title}>Which brand or source?</Text>
          {chips(brandsFor(medication), setBrand)}
        </>
      )}

      {step === 3 && (
        <>
          <Text style={styles.title}>Your dose and schedule</Text>
          <Text style={journal.body}>Enter your prescribed dose. Ciraya records your plan and doesn’t recommend dose changes.</Text>
          <TextInput
            style={styles.input}
            placeholder="Dose in mg (e.g. 0.5)"
            keyboardType="decimal-pad"
            value={dose}
            onChangeText={setDose}
          />
          {form !== 'Daily pill' && chips(DAYS, setDay)}
          {form === 'Daily pill' && (
            <Pressable
              style={styles.button}
              onPress={() => {
                if (parsePositiveDecimal(dose) === null) {
                  setError('Enter a valid positive dose in mg.');
                  return;
                }
                setError('');
                setStep(4);
              }}
            >
              <Text style={styles.buttonText}>Continue</Text>
            </Pressable>
          )}
        </>
      )}

      {step === 4 && (
        <>
          <Text style={styles.title}>Starting weight</Text>
          <TextInput
            style={styles.input}
            placeholder="Weight in lb (e.g. 210)"
            keyboardType="decimal-pad"
            value={weight}
            onChangeText={setWeight}
          />
          <Pressable
            style={styles.button}
            onPress={() => {
              if (parseWeight(weight) === null) {
                setError('Enter a weight above zero and up to 2,000 lb.');
                return;
              }
              setError('');
              setStep(5);
            }}
          >
            <Text style={styles.buttonText}>Continue</Text>
          </Pressable>
        </>
      )}

      {step === 5 && (
        <>
          <Text style={styles.title}>What’s your goal?</Text>
          {chips(GOALS, setGoal)}
        </>
      )}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { ...journal.page, gap: 12 },
  error: { color: '#B42318', textAlign: 'center' },
  progress: { color: '#50675D', textAlign: 'center' },
  title: { ...journal.title, fontSize: 31, marginBottom: 10 },
  body: { color: '#444', fontSize: 15, lineHeight: 21, textAlign: 'center' },
  fine: { color: '#50675D', fontSize: 12, lineHeight: 16, textAlign: 'center' },
  option: {
    borderWidth: 1,
    borderColor: '#106557',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 14,
  },
  optionText: { textAlign: 'center', fontWeight: '600', color: '#106557' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 14,
    fontSize: 16,
    textAlign: 'center',
  },
  button: { ...journal.primary },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '600' },
});
