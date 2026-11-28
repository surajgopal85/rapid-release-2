import { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Purchases from 'react-native-purchases';
import { REVENUECAT_IOS_KEY } from './config/branding';
import Onboarding from './components/Onboarding';
import Home from './components/Home';
import { loadProfile } from './store/profile';

export default function App() {
  const [screen, setScreen] = useState<'loading' | 'onboarding' | 'home'>('loading');

  useEffect(() => {
    try {
      Purchases.configure({ apiKey: REVENUECAT_IOS_KEY });
    } catch (e) {
      console.log('RevenueCat not available in Expo Go yet', e);
    }
    (async () => {
      const p = await loadProfile();
      setScreen(p ? 'home' : 'onboarding');
    })();
  }, []);

  if (screen === 'loading') {
    return (
      <View style={styles.container}>
        <Text>Loading…</Text>
      </View>
    );
  }
  if (screen === 'home') return <Home onReset={() => setScreen('onboarding')} />;
  return <Onboarding onComplete={() => setScreen('home')} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
