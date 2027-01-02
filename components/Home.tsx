import { brandsFor } from '../lib/records';
import Nourish from './Nourish';
import {loadFood} from '../store/nourish';
import {fresh} from '../lib/nourish';
import DeviceTools from './DeviceTools';
import { nativeJournal } from '../lib/nativeJournal';
import JournalReview from './JournalReview';
import SiteMap from './SiteMap';
import Activity from './Activity';
import WeekStory from './WeekStory';
import { Dashboard, symbols, Landscape, Metric, type Panel } from './Dashboard';
import { journal, ink, RecordSummary } from './JournalDesign';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Linking } from 'react-native';
import { loadProfile, type Profile } from '../store/profile';
import { loadDoses, logDose, type Dose } from '../store/doses';
import { loadWeights, logWeight, type WeightEntry as WeightRow } from '../store/weights';
import { isPositiveFinite } from '../lib/validation';
import LevelCurve from './LevelCurve';
import WeightEntrySheet from './WeightEntry';
import DataManager from './DataManager';
import ReminderCard from './ReminderCard';
import { INJECTION_SITES, supportsSite } from '../lib/injectionSites';
import { PRIVACY_URL, SUPPORT_URL, TERMS_URL, isHttps } from '../config/branding';
import CheckInSheet from './CheckInSheet';
import ProgressCard from './ProgressCard';
import { loadCheckIns, localDay, type CheckIn } from '../store/checkins';
import { weeklyReview } from '../lib/progress';
import OrganizationSheet from './OrganizationSheet';
import { loadInventory, loadHiddenSections } from '../store/organization';
import type { InventoryItem, Section } from '../lib/organization';

export default function Home({ onReset, onPreview }: { onReset: () => void; onPreview?: () => void }) {
  const [mealRequest, requestMeal] = useState(0);
  const [tab, setTab] = useState<Panel>('Today');
  useEffect(() => {
    const open = (url: string | null | undefined) => {
      if (url === 'glp1journal://journal') setTab('Journal');
      if (url === 'glp1journal://log') setTab('Log');
      if (url === 'glp1journal://progress') setTab('Progress');
    };
    void Linking.getInitialURL()
      .then(open)
      .catch(() => {});
    const subscription = Linking.addEventListener('url', (e) => {
      if (!doseLock.current && !confirming.current) open(e.url);
    });
    return () => subscription.remove();
  }, []);
  const [food,setFood]=useState(fresh);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [doses, setDoses] = useState<Dose[]>([]);
  const [weights, setWeights] = useState<WeightRow[]>([]);
  const [showWeightEntry, setShowWeightEntry] = useState(false);
  const [initialWeight, setInitialWeight] = useState<WeightRow>();
  const [showData, setShowData] = useState(false);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [checkin, setCheckin] = useState<{ entry?: CheckIn } | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [hidden, setHidden] = useState<Section[]>([]);
  const [organization, setOrganization] = useState<'inventory' | 'preferences' | 'report' | null>(
    null,
  );

  const [needsReload, setNeedsReload] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const doseLock = useRef(false);
  const [confirmDose, setConfirmDose] = useState(false);
  const confirming = useRef(false);
  confirming.current = confirmDose;
  const [editPlan, setEditPlan] = useState(false);
  const [site, setSite] = useState<string | null>(null);
  const [saved, setSaved] = useState('');
  const [savingDose, setSavingDose] = useState(false);
  const [error, setError] = useState('');
  const [loadingFailed, setLoadingFailed] = useState(false);

  const refresh = useCallback(async () => {
    const nextProfile = await loadProfile();
    const nextDoses = await loadDoses();
    const nextWeights = await loadWeights();
    const nextCheckins = await loadCheckIns();
    const nextInventory = await loadInventory();
    const nextHidden = await loadHiddenSections();
    setFood(await loadFood());
    setInventory(nextInventory);
    setHidden(nextHidden);
    setCheckins(nextCheckins);
    setProfile(nextProfile);
    setDoses(nextDoses);
    setWeights(nextWeights);
    setLoadingFailed(false);
  }, []);

  useEffect(() => {
    void Promise.resolve()
      .then(refresh)
      .catch(() => setLoadingFailed(true));
  }, [refresh]);

  if (!profile) {
    return (
      <View style={styles.container}>
        <Text style={styles.body}>
          {loadingFailed ? 'Could not load your plan.' : 'Loading your plan…'}
        </Text>
        {loadingFailed && (
          <Pressable
            style={styles.button}
            onPress={() => {
              refresh().catch(() => setLoadingFailed(true));
            }}
          >
            <Text style={styles.buttonText}>Retry</Text>
          </Pressable>
        )}
      </View>
    );
  }

  const day = localDay();
  const sameDay = doses.find((d) => localDay(new Date(d.takenAt)) === day);
  const take = async () => {
    if (doseLock.current || !confirmDose || needsReload || (sameDay && !reviewed)) return;
    if (!isPositiveFinite(profile.doseMg)) {
      setError('Your saved dose is invalid. No dose was logged.');
      setConfirmDose(false);
      return;
    }
    doseLock.current = true;
    setSaved('');
    setSavingDose(true);
    setError('');
    try {
      await logDose(
        {
          doseMg: profile.doseMg,
          takenAt: new Date().toISOString(),
          medication: profile.medication,
          form: profile.form,
          brand: profile.brand,
          site: supportsSite(profile.form) ? site : null,
        },
        doses[0]?.id ?? null,
      );
      setConfirmDose(false);
      try {
        await refresh();
        setTab('Today');
        setSaved('Dose recorded');
        void nativeJournal?.feedback().catch(() => {});
      } catch {
        setNeedsReload(true);
        setError('Dose saved. Refresh history before logging again.');
      }
    } catch {
      setNeedsReload(true);
      setError('Could not verify this entry. Refresh and check your history before retrying.');
      setConfirmDose(false);
    } finally {
      doseLock.current = false;
      setSavingDose(false);
    }
  };

  const today = checkins.find((c) => c.day === localDay());
  const review = weeklyReview(weights, doses, checkins);
  const last = doses[0];

  const isToday = tab === 'Today';
  const isLog = tab === 'Log';
  const isHistory = tab === 'Journal';
  const isProgress = tab === 'Progress';
  const isYou = tab === 'You';
  const mismatch = !brandsFor(profile.medication).includes(profile.brand);
  const editWeight = (row: WeightRow) => {
    setSaved('');
    setInitialWeight(row);
    setShowData(true);
  };
  const correctPlan = () => {
    setEditPlan(true);
    setShowData(true);
  };
  const locked = savingDose || confirmDose;
  const lastSite = doses.find(
    (d) =>
      d.site &&
      d.brand === profile.brand &&
      d.form === profile.form &&
      d.medication === profile.medication,
  );
  return (
    <Dashboard
      openMeals={() => requestMeal(n => n + 1)}
      actions={[
        {
          title: 'Medication',
          detail: 'Review a dose before logging',
          icon: symbols.dose,
          run: () => {
            if (mismatch) return correctPlan();
            setTab('Log');
            if (!needsReload) {
              setSite(null);
              setReviewed(false);
              setError('');
              setConfirmDose(true);
            }
          },
        },
        {
          title: 'Weight',
          detail: 'Record a weigh-in',
          icon: symbols.weight,
          run: () => setShowWeightEntry(true),
        },
        {
          title: 'Meal',
          detail: 'Explore Nourish and log a dish',
          icon: symbols.meal,
          run: () => {
            setTab('Today');
            requestMeal(n => n + 1);
          },
        },
        {
          title: 'Daily check-in',
          detail: 'Symptoms, water, protein, waist and notes',
          icon: symbols.check,
          run: () => setCheckin({ entry: today }),
        },
        {
          title: 'Past entry',
          detail: 'Add or correct your history',
          icon: symbols.past,
          run: () => setShowData(true),
        },
      ]}
      panel={tab}
      select={(p) => {
        setSaved('');
        setTab(p);
      }}
      locked={locked || showData || showWeightEntry || !!checkin || !!organization}
    >
      {__DEV__ && isYou && onPreview && (
        <Pressable accessibilityRole="button" style={journal.card} onPress={onPreview}>
          <Text style={journal.label}>DEVELOPMENT</Text>
          <Text style={journal.heading}>Try the sample journal →</Text>
          <Text style={journal.body}>Test records stay on this device. Reload to return to full access.</Text>
        </Pressable>
      )}
      {isToday && saved && !locked && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setSaved('')}
          style={[journal.card, { backgroundColor: '#E3EFE5' }]}
        >
          <Text accessibilityLiveRegion="polite" style={journal.link}>
            ✓ {saved} · Dismiss
          </Text>
        </Pressable>
      )}
      {isToday && !confirmDose && (
        <Landscape
          label="RECORDED PLAN"
          title={profile.brand}
          detail={
            profile.doseMg +
            ' mg · ' +
            (profile.form === 'Daily pill' ? 'Daily' : profile.scheduleDay)
          }
        >
          <Text style={{ color: '#FFF1DB', fontSize: 14, lineHeight: 20 }}>
            {last
              ? 'Last log · ' +
                (last.brand ?? 'Medication unknown') +
                ' · ' +
                last.doseMg +
                ' mg · ' +
                new Date(last.takenAt).toLocaleString()
              : 'No doses logged yet'}
          </Text>
          {supportsSite(profile.form) && lastSite && (
            <Text style={{ color: 'white' }}>Last recorded site · {lastSite.site}</Text>
          )}
        </Landscape>
      )}
      {isLog && (
        <Text style={journal.body}>
          {profile.brand} · {profile.doseMg} mg · Record only a dose you already took.
        </Text>
      )}
      {(isToday || isLog) && mismatch && (
        <Pressable accessibilityRole="button" style={journal.card} onPress={correctPlan}>
          <Text style={journal.heading}>Check your medication plan</Text>
          <Text style={journal.body}>{profile.brand} and {profile.medication} don’t match. Check your prescription before logging. Past entries stay unchanged.</Text>
          <Text style={journal.link}>Edit plan →</Text>
        </Pressable>
      )}
      {(isToday || isLog) && !mismatch && (
        <>
          {confirmDose ? (
            <View style={{ gap: 8 }}>
              <Text style={styles.body}>
                Record {profile.brand} · {profile.doseMg} mg as already taken now?
              </Text>
              {sameDay && (
                <View style={styles.card}>
                  <Text accessibilityRole="alert" style={styles.sectionTitle}>
                    Already logged today
                  </Text>
                  <Text style={styles.body}>
                    {sameDay.brand ?? 'Medication unknown'} · {sameDay.doseMg} mg at{' '}
                    {new Date(sameDay.takenAt).toLocaleTimeString()}
                  </Text>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: reviewed }}
                    disabled={savingDose}
                    onPress={() => setReviewed((v) => !v)}
                    style={{ minHeight: 44, justifyContent: 'center' }}
                  >
                    <Text style={styles.link}>{reviewed ? '✓' : '□'} This is a separate entry</Text>
                  </Pressable>
                </View>
              )}
              <Text style={styles.row}>
                For an earlier time, cancel and use the history editor.
              </Text>
              {supportsSite(profile.form) && (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Recorded injection site (optional)</Text>
                  <SiteMap site={site} choose={setSite} disabled={savingDose} doses={doses} />
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {INJECTION_SITES.map((s) => (
                      <Pressable
                        key={s}
                        disabled={savingDose}
                        accessibilityRole="button"
                        accessibilityState={{ selected: site === s }}
                        onPress={() => setSite((v) => (v === s ? null : s))}
                        style={{
                          padding: 10,
                          borderWidth: 1,
                          borderColor: '#176B55',
                          borderRadius: 12,
                          backgroundColor: site === s ? '#DCE9DE' : 'white',
                        }}
                      >
                        <Text>{s}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <Text style={styles.row}>
                    Record the location you used; no site recommendation is provided.
                  </Text>
                </View>
              )}
              <Pressable
                style={styles.button}
                accessibilityRole="button"
                onPress={take}
                disabled={savingDose || (!!sameDay && !reviewed)}
              >
                <Text style={styles.buttonText}>
                  {savingDose
                    ? 'Saving…'
                    : sameDay && !reviewed
                      ? 'Review today’s entry above'
                      : 'Confirm dose log'}
                </Text>
              </Pressable>
              <Pressable disabled={savingDose} onPress={() => setConfirmDose(false)}>
                <Text style={styles.body}>Cancel</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={styles.button}
              onPress={() => {
                setSite(null);
                setReviewed(false);
                setError('');
                setConfirmDose(true);
              }}
              disabled={savingDose || needsReload}
            >
              <Text style={styles.buttonText}>Log dose · {profile.doseMg} mg</Text>
            </Pressable>
          )}
        </>
      )}
      {!!error && <Text style={styles.error}>{error}</Text>}

      {needsReload && (
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          disabled={savingDose}
          onPress={async () => {
            if (doseLock.current) return;
            doseLock.current = true;
            setSaved('');
            setSavingDose(true);
            try {
              await refresh();
              setNeedsReload(false);
              setError('');
            } catch {
              setError('History still unavailable. Try refreshing again.');
            } finally {
              doseLock.current = false;
              setSavingDose(false);
            }
          }}
        >
          <Text style={styles.buttonText}>Refresh dose history</Text>
        </Pressable>
      )}

      {(isToday || isHistory) && !locked && (
        <Nourish request={mealRequest} consume={requestMeal} profile={profile} doses={doses} checks={checkins} history={isHistory}
          food={food} update={setFood} checkIn={()=>setCheckin({entry:today})}/>
      )}
      {isToday && !locked && !hidden.includes('review') && (
        <Activity
          entries={[
            hidden.includes('weight') ? [] : weights,
            doses,
            hidden.includes('checkin') ? [] : checkins,
          ]}
          open={() => setTab('Progress')}
        />
      )}
      {isToday && !locked && (
        <View style={journal.row}>
          {!hidden.includes('weight') && (
            <Metric
              trend={weights
                .slice(0, 10)
                .reverse()
                .map((w) => w.weightLb)}
              label={weights.length ? 'LOG WEIGHT' : 'WEIGHT'}
              value={weights.length ? 'Last · ' + weights[0].weightLb + ' lb' : 'Log weight'}
              open={() => setShowWeightEntry(true)}
            />
          )}
          <Metric label="DOSE LOGS" value={String(doses.length)} open={() => setTab('Journal')} />
        </View>
      )}
      {isToday && !locked && !hidden.includes('weight') && weights.length > 0 && (
        <Pressable accessibilityRole="button" onPress={() => editWeight(weights[0])}>
          <Text style={journal.link}>Edit latest weigh-in · {new Date(weights[0].loggedAt).toLocaleDateString()} →</Text>
        </Pressable>
      )}
      {isLog && !locked && (
        <>
          <Pressable
            accessibilityRole="button"
            style={journal.card}
            onPress={() => setShowWeightEntry(true)}
          >
            <Text style={journal.heading}>Log weight</Text>
            <Text style={journal.body}>
              {weights.length
                ? 'Last entry · ' + weights[0].weightLb + ' lb'
                : 'Record your first weigh-in'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={journal.card}
            onPress={() => setShowData(true)}
          >
            <Text style={journal.heading}>Add a past entry</Text>
            <Text style={journal.body}>
              Choose a dose or weight and enter its original date and time.
            </Text>
          </Pressable>
        </>
      )}
      {isHistory && (
        <JournalReview
          entries={checkins}
          weights={weights}
          maintain={profile.goal === 'Maintain weight'}
          edit={(entry) => setCheckin({ entry })}
        />
      )}
      {isHistory && (
        <>
          {doses.length > 0 && (
            <View style={journal.card}>
              <Text style={journal.label}>RECENT DOSES · {doses.length} TOTAL</Text>
              {doses.slice(0, 5).map((d) => (
                <View
                  key={d.id}
                  style={{ gap: 3, borderTopWidth: 1, borderColor: '#E7E5DA', paddingTop: 10 }}
                >
                  <RecordSummary kind="Medication" at={d.takenAt} detail={d.site ?? undefined}
                    value={(d.brand ?? 'Medication unknown') + ' · ' + d.doseMg + ' mg'} />
                </View>
              ))}
            </View>
          )}

          {!doses.length && <Text style={journal.body}>No doses recorded yet.</Text>}
        </>
      )}
      {isProgress && (
        <>
          {/* Production release requires independent clinical and policy review. */}
          {__DEV__ && <LevelCurve profile={profile} />}
          <ProgressCard weights={weights} doses={doses} startWeight={profile.startWeightLb} />
          <WeekStory entries={[weights, doses, checkins]} />
          <Pressable
            style={styles.button}
            disabled={savingDose || confirmDose}
            onPress={() => setShowWeightEntry(true)}
          >
            <Text style={styles.buttonText}>Log weight</Text>
          </Pressable>
          {weights.slice(0, 5).map((w) => (
            <Pressable key={w.id} accessibilityRole="button" style={journal.card}
              onPress={() => editWeight(w)}>
              <RecordSummary kind="Weight" value={w.weightLb + ' lb'} at={w.loggedAt} />
              <Text style={journal.link}>Edit weigh-in →</Text>
            </Pressable>
          ))}
        </>
      )}
      {(isHistory || isLog || (isToday && !hidden.includes('checkin'))) && !locked && (
        <View style={styles.card}>
          <Text style={styles.eyebrow}>DAILY CHECK-IN</Text>
          <Text style={styles.sectionTitle}>
            {today ? 'Check-in recorded' : 'How are you feeling?'}
          </Text>
          <Text style={styles.body}>Water, nutrition, sleep, mood, symptoms and notes.</Text>
          {today && (
            <Text style={styles.body}>
              {[
                today.waterMl != null && today.waterMl + ' mL water',
                today.proteinG != null && today.proteinG + ' g protein',
                today.fiberG != null && today.fiberG + ' g fiber',
                today.calories != null && today.calories + ' kcal',
                today.sleepHours != null && today.sleepHours + ' h sleep',
                today.mood != null && 'Mood ' + today.mood + '/5',
                today.waistCm != null && today.waistCm + ' cm waist',
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          )}
          <Pressable
            style={styles.button}
            disabled={savingDose || confirmDose || showWeightEntry}
            onPress={() => setCheckin({ entry: today })}
          >
            <Text style={styles.buttonText}>
              {today ? 'Edit today’s check-in' : 'Start check-in'}
            </Text>
          </Pressable>
        </View>
      )}

      {isToday && !hidden.includes('review') && !locked && (
        <View style={styles.card}>
          <Text style={styles.eyebrow}>WEEKLY REVIEW</Text>
          <Text style={styles.sectionTitle}>Your week in perspective</Text>
          <Text style={styles.body}>A descriptive summary of your recorded history.</Text>
          <Pressable onPress={() => setShowReview((v) => !v)}>
            <Text style={styles.link}>{showReview ? 'Hide summary' : 'View summary'}</Text>
          </Pressable>
          {showReview && (
            <>
              <Text style={styles.row}>
                {review.from} — {review.to}
              </Text>
              <Text style={styles.sectionTitle}>
                {review.doseCount} dose records · {review.checkinCount} check-in days
              </Text>
              <Text style={styles.body}>
                {review.weightChange === null
                  ? 'Not enough recorded weights to calculate a change.'
                  : review.weightChange.toFixed(1) +
                    ' lb change between ' +
                    review.weightCount +
                    ' recorded weigh-ins'}
              </Text>
              {review.symptoms.map(([name, count]) => (
                <Text key={name} style={styles.row}>
                  {name}: recorded on {count} day{count === 1 ? '' : 's'}
                </Text>
              ))}
              <Text style={styles.row}>
                Missing entries do not mean absence of symptoms. No clinical interpretation is
                provided.
              </Text>
            </>
          )}
        </View>
      )}

      {isYou && (
        <DeviceTools
          refresh={refresh}
          empty={!food.logs.length && !weights.length && !doses.length && !checkins.length && !inventory.length}
        />
      )}
      {isYou && (
        <View style={journal.card}>
          <Text style={journal.label}>CURRENT PLAN</Text>
          <Text style={journal.heading}>
            {profile.brand} · {profile.doseMg} mg
          </Text>
          <Text style={journal.body}>
            {profile.form} · {profile.scheduleDay} · {profile.goal}
          </Text>
          <Text style={journal.body}>
            Changes apply to future entries. Previous records and reminders stay as saved.
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={savingDose || confirmDose}
            onPress={() => {
              setEditPlan(true);
              setShowData(true);
            }}
          >
            <Text style={journal.link}>Edit medication &amp; schedule</Text>
          </Pressable>
          {doses.length > 0 && (
            <Text style={journal.label}>RECORDED CHANGES · MOST RECENT FIRST</Text>
          )}
          {doses
            .filter((d, i) => {
              const prev = doses[i + 1];
              return (
                !prev ||
                prev.brand !== d.brand ||
                prev.form !== d.form ||
                prev.doseMg !== d.doseMg ||
                prev.medication !== d.medication
              );
            })
            .slice(0, 5)
            .map((d) => (
              <Text key={d.id} style={journal.body}>
                {new Date(d.takenAt).toLocaleDateString()} · {d.brand ?? 'Unknown'} · {d.doseMg} mg
              </Text>
            ))}
        </View>
      )}
      {(isYou || (isToday && !hidden.includes('inventory') && !locked)) && (
        <View style={styles.card}>
          <Text style={styles.eyebrow}>YOUR SUPPLIES</Text>
          <Text style={styles.sectionTitle}>Medication inventory</Text>
          {inventory.slice(0, 3).map((item) => (
            <Text key={item.id} style={styles.body}>
              {item.name} · {item.quantity} {item.unit.toLowerCase()}
            </Text>
          ))}
          {!inventory.length && (
            <Text style={styles.body}>Keep a manual count of supplies on hand.</Text>
          )}
          <Pressable
            disabled={savingDose || confirmDose || showWeightEntry}
            onPress={() => setOrganization('inventory')}
          >
            <Text style={styles.link}>Manage inventory</Text>
          </Pressable>
        </View>
      )}

      {(isYou || (isToday && !hidden.includes('reminder') && !locked)) && <ReminderCard />}
      {(isYou || isHistory) && (
        <>
          <View style={styles.card}>
            <Text style={styles.eyebrow}>APPOINTMENT READY</Text>
            <Text style={styles.sectionTitle}>Bring your journal along</Text>
            <Text style={styles.body}>
              Prepare a summary of recorded medication, weight and check-ins.
            </Text>
            <Pressable
              disabled={savingDose || confirmDose || showWeightEntry}
              onPress={() => setOrganization('report')}
            >
              <Text style={styles.link}>Create appointment summary</Text>
            </Pressable>
          </View>
          <Pressable
            style={styles.button}
            disabled={savingDose || confirmDose || showWeightEntry}
            onPress={() => setShowData(true)}
          >
            <Text style={styles.buttonText}>History &amp; settings</Text>
          </Pressable>
        </>
      )}
      {isYou && (
        <>
          <Pressable
            disabled={savingDose || confirmDose || showWeightEntry}
            onPress={() => setOrganization('preferences')}
          >
            <Text style={styles.link}>Customize dashboard</Text>
          </Pressable>
          <View style={styles.card}>
            <Text style={styles.eyebrow}>ACCOUNT & SUPPORT</Text>
            {[
              ['Manage Apple subscription', 'https://apps.apple.com/account/subscriptions'],
              ['Privacy', PRIVACY_URL],
              ['Terms', TERMS_URL],
              ['Support', SUPPORT_URL],
            ]
              .filter(([, url]) => isHttps(url))
              .map(([label, url]) => (
                <Pressable
                  key={label}
                  onPress={() => {
                    void Linking.openURL(url).catch(() => setError('Could not open link.'));
                  }}
                >
                  <Text style={styles.link}>{label}</Text>
                </Pressable>
              ))}
          </View>
        </>
      )}
      {organization && (
        <OrganizationSheet
          mode={organization}
          items={inventory}
          hidden={hidden}
          onClose={() => setOrganization(null)}
          onRefresh={refresh}
        />
      )}
      {checkin && (
        <CheckInSheet entry={checkin.entry} onClose={() => setCheckin(null)} onRefresh={refresh} />
      )}
      {showData && (
        <DataManager
          profile={profile}
          doses={doses}
          weights={weights}
          initialWeight={initialWeight}
          startInPlan={editPlan}
          onClose={() => {
            setInitialWeight(undefined);
            setEditPlan(false);
            setShowData(false);
          }}
          onRefresh={refresh}
          onReset={onReset}
        />
      )}
      <WeightEntrySheet
        visible={showWeightEntry}
        onClose={() => setShowWeightEntry(false)}
        onSave={async (w) => {
          await logWeight(w);
          setSaved('Weight recorded · ' + w + ' lb');
          setTab('Today');
          setShowWeightEntry(false);
          try {
            await refresh();
          } catch {
            setError('Weight saved, but the history could not refresh. Reopen the app to view it.');
          }
        }}
      />
    </Dashboard>
  );
}

const styles = StyleSheet.create({
  container: journal.page,
  eyebrow: journal.label,
  card: journal.card,
  sectionTitle: journal.heading,
  link: { color: '#176B55', fontWeight: '700', paddingVertical: 8 },
  error: { color: '#B42318', textAlign: 'center' },
  title: { fontSize: 36, fontWeight: '700', color: '#173D32' },
  body: { color: '#444', fontSize: 15, textAlign: 'center' },
  row: { color: '#666', fontSize: 13, textAlign: 'center' },
  button: journal.primary,
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '700', fontSize: 16 },
});
