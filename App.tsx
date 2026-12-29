import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import Purchases, { type CustomerInfo } from 'react-native-purchases';
import { configurePurchases, hasPremium } from './lib/subscriptions';
import Onboarding from './components/Onboarding';
import Home from './components/Home';
import Preview from './components/Preview';
import Archive from './components/Archive';
import Paywall from './components/Paywall';
import { loadProfile } from './store/profile';

export default function App() {
  const [profile, setProfile] = useState<boolean | null>(null);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const [info, setInfo] = useState<CustomerInfo | null>(null);
  const [clock, setClock] = useState(Date.now);
  const [checking, setChecking] = useState(true);
  const revision = useRef(0);
  const [screen, setScreen] = useState<'preview' | 'paywall' | 'archive'>('preview');
  const [previous, setPrevious] = useState<'preview' | 'archive'>('preview');
  const refreshProfile = useCallback(async () => {
    const p = await loadProfile();
    setProfile(!!p);
    setError(false);
    setScreen('preview');
  }, []);
  useEffect(() => {
    void loadProfile()
      .then((p) => {
        setProfile(!!p);
        setScreen('preview');
      })
      .catch(() => setError(true));
  }, []);
  const onInfo = useCallback((customer: CustomerInfo) => {
    revision.current++;
    setInfo(customer);
    setClock(Date.now());
    setChecking(false);
  }, []);
  useEffect(() => {
    let live = true;
    let installed = false;
    const listener = (customer: CustomerInfo) => {
      if (live) onInfo(customer);
    };
    // Never let a slow read replace a newer purchase, restore or SDK update.
    const refresh = async () => {
      if (!installed || !live) return;
      const request = ++revision.current;
      try {
        const customer = await Purchases.getCustomerInfo();
        if (live && revision.current === request) onInfo(customer);
      } catch {
        if (live) setClock(Date.now());
      } finally {
        if (live) setChecking(false);
      }
    };
    // Offline users must still be able to reach their local records.
    const timeout = setTimeout(() => {
      if (live) setChecking(false);
    }, 4000);
    void Promise.resolve().then(() => {
      if (!live) return;
      try {
        if (configurePurchases()) {
          Purchases.addCustomerInfoUpdateListener(listener);
          installed = true;
          setReady(true);
          void refresh();
        } else setChecking(false);
      } catch {
        setReady(false);
        setChecking(false);
      }
    });
    const state = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        setClock(Date.now());
        void refresh();
      }
    });
    const timer = setInterval(() => {
      setClock(Date.now());
      void refresh();
    }, 60000);
    return () => {
      live = false;
      clearTimeout(timeout);
      clearInterval(timer);
      state.remove();
      if (installed) Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, [onInfo]);
  const [testFull, setTestFull] = useState(true);
  const active = hasPremium(info, clock) || (__DEV__ && testFull);
  const reset = () => {
    setProfile(false);
    setScreen('preview');
  };
  const subscribe = (from: 'preview' | 'archive') => {
    setPrevious(from);
    setScreen('paywall');
  };
  if (error)
    return (
      <View style={s.center}>
        <Text>Could not open local records.</Text>
        <Pressable
          onPress={() => {
            void refreshProfile().catch(() => setError(true));
          }}
        >
          <Text style={s.link}>Retry</Text>
        </Pressable>
      </View>
    );
  if (profile === null || checking)
    return (
      <View style={s.center}>
        <Text>Opening your journal…</Text>
      </View>
    );
  if (active)
    return profile ? (
      <Home onReset={reset} onPreview={__DEV__ ? () => {
        setScreen('preview');
        setTestFull(false);
      } : undefined} />
    ) : (
      <Onboarding
        onComplete={() => {
          setProfile(true);
          setScreen('preview');
        }}
      />
    );
  if (screen === 'paywall')
    return <Paywall ready={ready} onInfo={onInfo} onBack={() => setScreen(previous)} />;
  if (profile && screen === 'archive')
    return (
      <Archive
        onReset={reset}
        onSubscribe={() => subscribe('archive')}
        onPreview={() => setScreen('preview')}
      />
    );
  return (
    <Preview
      onTest={__DEV__ ? () => setTestFull(true) : undefined}
      onSubscribe={() => subscribe('preview')}
      onArchive={profile ? () => setScreen('archive') : undefined}
    />
  );
}
const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 },
  link: { color: '#176B55', fontWeight: '700' },
});
