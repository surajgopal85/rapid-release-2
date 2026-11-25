import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Paywall from './Paywall';

const STEPS: { title: string; options: string[] }[] = [
  { title: 'Which medication are you on?', options: ['Semaglutide', 'Tirzepatide', 'Other'] },
  { title: 'How do you take it?', options: ['Weekly shot', 'Daily pill', 'Compounded vial'] },
  { title: 'Which brand or source?', options: ['Ozempic', 'Wegovy', 'Mounjaro', 'Zepbound', 'Compounded', 'Telehealth'] },
  { title: 'Your dose and schedule', options: ['Continue'] },
  { title: 'Start date and starting weight', options: ['Continue'] },
  { title: "What's your goal?", options: ['Stay consistent', 'Lose weight', 'Maintain'] },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);

  if (done) return <Paywall />;

  if (step >= STEPS.length) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Your plan</Text>
        <Text style={styles.body}>
          Example summary: Tuesdays, 0.5 mg, level peaks ~Day 2.
          (Your real answers get saved and calculated on Day 2.)
        </Text>
        <Pressable style={styles.button} onPress={() => setDone(true)}>
          <Text style={styles.buttonText}>See plans</Text>
        </Pressable>
      </View>
    );
  }

  const s = STEPS[step];
  return (
    <View style={styles.container}>
      <Text style={styles.progress}>Step {step + 1} of {STEPS.length}</Text>
      <Text style={styles.title}>{s.title}</Text>
      {s.options.map((o) => (
        <Pressable key={o} style={styles.option} onPress={() => setStep(step + 1)}>
          <Text style={styles.optionText}>{o}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center', gap: 14 },
  progress: { color: '#888', textAlign: 'center' },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  body: { color: '#444', fontSize: 15, lineHeight: 21, textAlign: 'center' },
  option: { borderWidth: 1, borderColor: '#0E7C66', borderRadius: 10, padding: 14 },
  optionText: { textAlign: 'center', fontWeight: '600', color: '#0E7C66' },
  button: { backgroundColor: '#0E7C66', borderRadius: 8, padding: 12 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '600' },
});
