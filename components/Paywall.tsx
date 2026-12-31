import { journal, Horizon, ink } from './JournalDesign';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Purchases, {
  INTRO_ELIGIBILITY_STATUS,
  type CustomerInfo,
  type PurchasesPackage,
} from 'react-native-purchases';
import { isHttps, PRIVACY_URL, TERMS_URL, SUPPORT_URL } from '../config/branding';
import { hasPremium } from '../lib/subscriptions';

type Offer = { pkg: PurchasesPackage; period: 'year' | 'month'; trialDays: number | null };
type Props = { ready: boolean; onInfo: (info: CustomerInfo) => void; onBack: () => void };
const validPolicies = isHttps(PRIVACY_URL) && isHttps(SUPPORT_URL);
export default function Paywall({ ready, onInfo, onBack }: Props) {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(ready);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);
  const lock = useRef(false);
  useEffect(() => {
    if (!ready) return;
    let mounted = true;

    void (async () => {
      try {
        const current = (await Purchases.getOfferings()).current;
        const list: Offer[] = [];
        if (current?.annual?.product.subscriptionPeriod === 'P1Y') list.push({ pkg: current.annual, period: 'year', trialDays: null });
        if (current?.monthly?.product.subscriptionPeriod === 'P1M') list.push({ pkg: current.monthly, period: 'month', trialDays: null });
        if (list.length) {
          try {
            const status = await Purchases.checkTrialOrIntroductoryPriceEligibility(
              list.map((o) => o.pkg.product.identifier),
            );
            for (const offer of list) {
              const intro = offer.pkg.product.introPrice;
              if (
                offer.period === 'year' &&
                intro?.price === 0 &&
                intro.cycles === 1 &&
                status[offer.pkg.product.identifier]?.status ===
                  INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE
              ) {
                if (intro.period === 'P7D' || intro.period === 'P1W') offer.trialDays = 7;
              }
            }
          } catch {
            /* Never promise a trial if eligibility is unknown. */
          }
        }
        if (mounted) {
          setOffers(list);
          setSelected(list[0]?.pkg.identifier ?? '');
          if (!list.length) setNotice('Plans are temporarily unavailable. Try again later.');
        }
      } catch {
        if (mounted) {
          setOffers([]);
          setNotice('Could not load plans. Check your connection and retry.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [ready, retry]);
  const current = offers.find((o) => o.pkg.identifier === selected);
  const run = async (restore: boolean) => {
    if (lock.current || !ready || (!restore && (!current || !validPolicies))) return;
    lock.current = true;
    setBusy(true);
    setNotice('');
    try {
      const info = restore
        ? await Purchases.restorePurchases()
        : (await Purchases.purchasePackage(current!.pkg)).customerInfo;
      if (!hasPremium(info))
        setNotice(
          restore
            ? 'No active subscription found.'
            : 'Purchase is not active yet. Check your App Store account or try restoring.',
        );
      onInfo(info);
    } catch (e) {
      if (!(typeof e === 'object' && e !== null && 'userCancelled' in e && e.userCancelled))
        setNotice('Could not complete the request. Check your App Store account and try again.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const open = (url: string) => {
    if (isHttps(url)) void Linking.openURL(url).catch(() => setNotice('Could not open this link.'));
  };
  return (
    <ScrollView contentContainerStyle={journal.page}>
      <Pressable disabled={busy} onPress={onBack} accessibilityRole="button">
        <Text style={s.link}>‹ Back to preview or history</Text>
      </Pressable>
      <View style={journal.hero}>
        <View style={{ padding: 21, paddingBottom: 0, gap: 10 }}>
          <Text style={[journal.label, { color: '#C4E4D2' }]}>DAYRISE  /  PREMIUM</Text>
          <Text accessibilityRole="header" style={[journal.title, { color: 'white', fontSize: 30 }]}>
            Your week, from shot to supper
          </Text>
          <Text style={[journal.body, { color: 'white' }]}>
            Log medication and see how your appetite, mood and energy change. Explore meal ideas with Nourish and bring a weekly summary to your next visit.
          </Text>
        </View>
        <Horizon />
      </View>
      <Text style={journal.heading}>Choose a plan</Text>
      {__DEV__ && !ready && (
        <View style={journal.card}>
          <Text style={journal.label}>DESIGN PREVIEW · US PRICES · NO PURCHASE</Text>
          <Text style={s.price}>$39.99 / year</Text>
          <Text style={s.body}>7 days free for eligible new subscribers, then $39.99 per year.</Text>
          <Text style={s.price}>$5.99 / month</Text>
        </View>
      )}
      {loading && <Text style={s.body}>Loading current App Store prices…</Text>}
      {!ready && (
        <Text style={s.notice}>
          Subscriptions are not available in this build. You can still explore the sample journal or view
          existing records.
        </Text>
      )}
      {offers.map((o) => (
        <Pressable
          key={o.pkg.identifier}
          disabled={busy}
          accessibilityRole="radio"
          accessibilityState={{ checked: selected === o.pkg.identifier }}
          onPress={() => setSelected(o.pkg.identifier)}
          style={[s.offer, selected === o.pkg.identifier && s.selected]}
        >
          <Text style={s.eyebrow}>
            {selected === o.pkg.identifier ? '◉  ' : '○  '}
            {o.period === 'year' ? 'ANNUAL' : 'MONTHLY'}
          </Text>
          <Text style={s.price}>
            {o.pkg.product.priceString} / {o.period}
          </Text>
          {o.trialDays && (
            <Text style={s.body}>
              {o.trialDays} days free, then {o.pkg.product.priceString} per year
            </Text>
          )}
        </Pressable>
      ))}
      {current && (
        <>
          <Pressable
            disabled={busy || !validPolicies}
            onPress={() => {
              void run(false);
            }}
            accessibilityRole="button"
            style={[journal.primary, (!validPolicies || busy) && { opacity: 0.5 }]}
          >
            <Text style={s.white}>
              {busy ? 'Working…' : current.trialDays ? 'Start 7-day free trial' : current.period === 'year' ? 'Continue with annual' : 'Continue with monthly'}
            </Text>
          </Pressable>
          <Text style={s.body}>
            Renews at {current.pkg.product.priceString} per {current.period} unless canceled. Apple shows
            final price and any eligible offer before confirmation. Manage or cancel in Apple
            subscriptions.
          </Text>
        </>
      )}
      <Text style={journal.body}>
        After your subscription ends, you can still view, export and delete your records.
      </Text>
      {ready && !loading && !notice && !validPolicies && (
        <Text style={s.notice}>
          Checkout is unavailable. You can still restore a purchase or return to your journal.
        </Text>
      )}
      {!!notice && (
        <Text accessibilityRole="alert" style={s.notice}>
          {notice}
        </Text>
      )}
      {ready && (
        <>
          <Pressable
            disabled={busy || loading}
            onPress={() => {
              setOffers([]);
              setNotice('');
              setLoading(true);
              setRetry((v) => v + 1);
            }}
          >
            <Text style={s.link}>Refresh plans</Text>
          </Pressable>
          <Pressable
            disabled={busy}
            onPress={() => {
              void run(true);
            }}
          >
            <Text style={s.link}>Restore purchases</Text>
          </Pressable>
        </>
      )}
      <Pressable onPress={() => open('https://apps.apple.com/account/subscriptions')}>
        <Text style={s.link}>Manage Apple subscriptions</Text>
      </Pressable>
      <View style={s.links}>
        {isHttps(PRIVACY_URL) && (
          <Pressable onPress={() => open(PRIVACY_URL)}>
            <Text style={s.link}>Privacy</Text>
          </Pressable>
        )}
        <Pressable onPress={() => open(TERMS_URL)}>
          <Text style={s.link}>Terms</Text>
        </Pressable>
        {isHttps(SUPPORT_URL) && (
          <Pressable onPress={() => open(SUPPORT_URL)}>
            <Text style={s.link}>Support</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  eyebrow: { color: '#46645A', fontWeight: '700', letterSpacing: 1.4, fontSize: 12 },
  title: { fontSize: 36, fontWeight: '700', color: '#173D32' },
  body: { color: '#53645C', lineHeight: 20, fontSize: 14 },
  offer: {
    padding: 18,
    borderWidth: 1,
    borderColor: '#BCCBC2',
    backgroundColor: 'white',
    borderRadius: 20,
    gap: 6,
  },
  selected: { borderWidth: 2, borderColor: ink, backgroundColor: '#E6F1E6' },
  price: { fontSize: 25, fontWeight: '700', color: '#173D32' },
  primary: { backgroundColor: '#176B55', borderRadius: 16, padding: 17 },
  white: { color: 'white', fontWeight: '700', textAlign: 'center' },
  link: { color: '#176B55', fontWeight: '600', paddingVertical: 13 },
  notice: { color: '#A12822', lineHeight: 20 },
  links: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
});
