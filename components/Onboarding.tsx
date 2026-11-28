import { useRef, useState } from 'react';
import { View, Text, Pressable, TextInput, StyleSheet } from 'react-native';
import Paywall from './Paywall';
import { saveProfile } from '../store/profile';
import { parsePositiveDecimal } from '../lib/validation';

const MEDS = ['Semaglutide', 'Tirzepatide', 'Other'];
const FORMS = ['Weekly shot', 'Daily pill', 'Compounded vial'];
const BRANDS = ['Ozempic', 'Wegovy', 'Mounjaro', 'Zepbound', 'Compounded', 'Telehealth'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const GOALS = ['Lose weight', 'Maintain weight', 'Just track my doses'];

export default function Onboarding({ onComplete }: { onComplete?: () => void }) {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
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

  if (done) return <Paywall onContinue={onComplete} />;

  const chips = (options: string[], pick: (v: string) => void) =>
    options.map((o) => (
      <Pressable key={o} style={styles.option} onPress={() => {
        if (step === 3 && parsePositiveDecimal(dose) === null) {
          setError('Enter a valid positive dose in mg.');
          return;
        }
        setError('');
        pick(o);
        setStep(step + 1);
      }}>
        <Text style={styles.optionText}>{o}</Text>
      </Pressable>
    ));

  // Step 6 finished -> summary screen
  if (step >= 6) {
    const scheduleDay = form === 'Daily pill' ? 'Daily' : day;
    const peak = form === 'Daily pill'
      ? 'a steady daily level'
      : 'level peaks ~Day 2 after each dose';
    const finish = async () => {
      if (savingRef.current) return;
      const doseMg = parsePositiveDecimal(dose);
      const startWeightLb = parsePositiveDecimal(weight);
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
        setDone(true);
      } catch {
        setError('Could not save your plan. Please try again.');
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    };
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Your plan</Text>
        <Text style={styles.body}>
          {brand} ({medication}), {dose} mg — {form === 'Daily pill' ? 'every day' : `every ${scheduleDay}`}.
          Starting weight {weight} lb. Expect {peak}.
        </Text>
        <Text style={styles.fine}>
          Estimate based on published half-life. For visualization only — not a measurement and not medical advice.
        </Text>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Pressable style={styles.button} onPress={finish} disabled={saving}>
          <Text style={styles.buttonText}>{saving ? 'Saving…' : 'See plans'}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.progress}>Step {step + 1} of 6</Text>

      {step === 0 && <>
        <Text style={styles.title}>Which medication are you on?</Text>
        {chips(MEDS, setMedication)}
      </>}

      {step === 1 && <>
        <Text style={styles.title}>How do you take it?</Text>
        {chips(FORMS, setForm)}
      </>}

      {step === 2 && <>
        <Text style={styles.title}>Which brand or source?</Text>
        {chips(BRANDS, setBrand)}
      </>}

      {step === 3 && <>
        <Text style={styles.title}>Your dose and schedule</Text>
        <TextInput
          style={styles.input}
          placeholder="Dose in mg (e.g. 0.5)"
          keyboardType="decimal-pad"
          value={dose}
          onChangeText={setDose}
        />
        {form !== 'Daily pill' && chips(DAYS, setDay)}
        {form === 'Daily pill' && (
          <Pressable style={styles.button} onPress={() => {
            if (parsePositiveDecimal(dose) === null) {
              setError('Enter a valid positive dose in mg.');
              return;
            }
            setError('');
            setStep(4);
          }}>
            <Text style={styles.buttonText}>Continue</Text>
          </Pressable>
        )}
      </>}

      {step === 4 && <>
        <Text style={styles.title}>Starting weight</Text>
        <TextInput
          style={styles.input}
          placeholder="Weight in lb (e.g. 210)"
          keyboardType="decimal-pad"
          value={weight}
          onChangeText={setWeight}
        />
        <Pressable style={styles.button} onPress={() => {
          if (parsePositiveDecimal(weight) === null) {
            setError('Enter a valid positive weight in lb.');
            return;
          }
          setError('');
          setStep(5);
        }}>
          <Text style={styles.buttonText}>Continue</Text>
        </Pressable>
      </>}

      {step === 5 && <>
        <Text style={styles.title}>What's your goal?</Text>
        {chips(GOALS, setGoal)}
      </>}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center', gap: 14 },
  error: { color: '#B42318', textAlign: 'center' },
  progress: { color: '#888', textAlign: 'center' },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  body: { color: '#444', fontSize: 15, lineHeight: 21, textAlign: 'center' },
  fine: { color: '#888', fontSize: 12, lineHeight: 16, textAlign: 'center' },
  option: { borderWidth: 1, borderColor: '#0E7C66', borderRadius: 10, padding: 14 },
  optionText: { textAlign: 'center', fontWeight: '600', color: '#0E7C66' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 14, fontSize: 16, textAlign: 'center' },
  button: { backgroundColor: '#0E7C66', borderRadius: 8, padding: 12 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '600' },
});
