import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { BRAND, PRICING } from '../config/branding';

export default function Paywall({ onContinue }: { onContinue?: () => void }) {
  const [notice, setNotice] = useState('');
  const pending = () =>
    setNotice('Sandbox products pending — checkout connects once store products exist.');

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Unlock {BRAND.appName}</Text>

      <View style={[styles.card, styles.cardBest]}>
        <Text style={styles.badge}>BEST VALUE</Text>
        <Text style={styles.price}>${PRICING.annual}/year</Text>
        <Text style={styles.sub}>
          {PRICING.annualTrialDays}-day free trial, then ${PRICING.annual}/year
        </Text>
        <Pressable style={styles.button} onPress={pending}>
          <Text style={styles.buttonText}>Start free trial</Text>
        </Pressable>
        {onContinue && (
          <Pressable onPress={onContinue}>
            <Text style={styles.link}>Sandbox: continue to app</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.price}>${PRICING.weekly}/week</Text>
        <Text style={styles.sub}>No trial. Renews weekly.</Text>
        <Pressable style={styles.button} onPress={pending}>
          <Text style={styles.buttonText}>Continue weekly</Text>
        </Pressable>
      </View>

      {!!notice && <Text style={styles.notice}>{notice}</Text>}

      <Text style={styles.honesty}>
        No trial trap: the annual trial is free for 7 days and we'll remind you
        before it ends. Your data lives on your phone, exports anytime, and
        stays readable if you cancel — export before you go and it's yours.
      </Text>

      <Pressable onPress={pending}>
        <Text style={styles.link}>Restore purchases</Text>
      </Pressable>
      <Text style={styles.terms}>Terms · Privacy</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center', gap: 16 },
  title: { fontSize: 26, fontWeight: '700', textAlign: 'center' },
  card: { borderWidth: 1, borderColor: '#ccc', borderRadius: 12, padding: 16, gap: 6 },
  cardBest: { borderColor: '#0E7C66', borderWidth: 2 },
  badge: { fontWeight: '700', color: '#0E7C66' },
  price: { fontSize: 22, fontWeight: '700' },
  sub: { color: '#555' },
  button: { backgroundColor: '#0E7C66', borderRadius: 8, padding: 12, marginTop: 8 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '600' },
  notice: { color: '#B45309', textAlign: 'center' },
  honesty: { color: '#444', fontSize: 13, lineHeight: 18 },
  link: { color: '#0E7C66', textAlign: 'center', fontWeight: '600' },
  terms: { color: '#888', textAlign: 'center', fontSize: 12 },
});
