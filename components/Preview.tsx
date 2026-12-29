import Nourish from './Nourish';
import { fresh } from '../lib/nourish';
import Activity from './Activity';
import WeekStory from './WeekStory';
import { Dashboard, symbols, Landscape, Metric, type Panel } from './Dashboard';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ProgressCard from './ProgressCard';
import { journal as s, ink, pine, RecordSummary } from './JournalDesign';

const sample = [185, 183.6, 184, 182.7].map((weightLb, i) => ({
  id: i + 1,
  weightLb,
  loggedAt: new Date(2026, 9, 1 + i * 7, 12).toISOString(),
}));
export default function Preview({
  onTest,
  onSubscribe,
  onArchive,
}: {
  onTest?: () => void;
  onSubscribe: () => void;
  onArchive?: () => void;
}) {
  const [mealRequest, requestMeal] = useState(0);
  const [tab, setTab] = useState<Panel>('Today');
  const [food,setFood] = useState(fresh);
  const [logged, setLogged] = useState(false);
  const [weighed, setWeighed] = useState(false);
  const [energy, setEnergy] = useState('');
  const weights = weighed
    ? [...sample, { id: 5, weightLb: 183.1, loggedAt: new Date(2026, 9, 22, 18).toISOString() }]
    : sample;
  const now = new Date(2026, 9, 22, 20);
  const doses = (logged ? [19, 22] : [19]).map((day) => ({
    takenAt: new Date(2026, 9, day, 12).toISOString(),
  }));
  const checks = [
    { day: '2026-10-18', energy: 3, appetite: null, symptoms: [] },
    ...(energy
      ? [
          {
            day: '2026-10-22',
            energy: energy === 'High' ? 5 : energy === 'Low' ? 1 : 3,
            appetite: null,
            symptoms: [],
          },
        ]
      : []),
  ];
  const history = [
    ...(logged ? ['Medication logged'] : []),
    ...(energy ? ['Energy · ' + energy] : []),
    ...(weighed ? ['Weight · 183.1 lb'] : []),
    ...food.logs.map(log => 'Meal · ' + log.name),
    'Weight · 182.7 lb',
  ];
  return (
    <Dashboard
      openMeals={() => requestMeal(n => n + 1)}
      actions={[
        {
          title: logged ? 'Undo sample dose' : 'Log a sample dose',
          detail: 'Oct 22 · Sample medication',
          icon: symbols.dose,
          run: () => {
            setLogged(!logged);
            setTab('Today');
          },
        },
        {
          title: weighed ? 'Undo sample weight' : 'Log a sample weight',
          detail: 'Oct 22 · 183.1 lb',
          icon: symbols.weight,
          run: () => {
            setWeighed(!weighed);
            setTab('Progress');
          },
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
          detail: 'Try an energy rating',
          icon: symbols.check,
          run: () => setTab('Log'),
        },
      ]}
      panel={tab}
      select={setTab}
      sample
    >
      {tab === 'Today' && onArchive && (
        <Pressable accessibilityRole="button" style={s.card} onPress={onArchive}>
          <Text style={s.link}>My records · View or export →</Text>
        </Pressable>
      )}
      {__DEV__ && tab === 'You' && onTest && (
        <Pressable accessibilityRole="button" style={s.card} onPress={onTest}>
          <Text style={s.link}>Return to full development access →</Text>
        </Pressable>
      )}
      {tab === 'Today' && (
        <>
          <Landscape
            label="MEDICATION  /  OCT 22"
            title={logged ? 'Sample dose logged' : 'Your weekly log'}
            detail={
              logged ? 'Oct 22 · Sample entry saved for this demo' : 'Last sample entry · Oct 19'
            }
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => setLogged(!logged)}
              style={p.light}
            >
              <Text style={{ color: ink, fontWeight: '700', fontSize: 16 }}>
                {logged ? 'Undo sample log' : 'Log a sample dose'}
              </Text>
            </Pressable>
          </Landscape>
          <Nourish sample={now} request={mealRequest} consume={requestMeal} history={false}
            profile={{brand:'Sample', medication:'Sample', form:'Weekly shot', doseMg:1,
              startWeightLb:185, goal:'', scheduleDay:'Monday'}}
            doses={doses.map((d,id)=>({...d,id,site:null,doseMg:1,brand:'Sample',medication:'Sample',form:'Weekly shot'}))}
            checks={checks.map(c=>({...c,notes:'',recordedAt:now.toISOString()}))} food={food} update={setFood} checkIn={()=>setTab('Log')}/>
          <View style={s.row}>
            <Metric
              trend={weights.map((w) => w.weightLb)}
              label="WEIGHT"
              value={weighed ? '183.1 lb' : '182.7 lb'}
              open={() => setTab('Progress')}
            />
            <Metric label="DOSE LOGS" value={logged ? '2' : '1'} open={() => setTab('Journal')} />
          </View>
          <Activity entries={[weights, doses, checks, now]} open={() => setTab('Progress')} />
        </>
      )}
      {tab === 'Log' && (
        <Pressable accessibilityRole="button" onPress={() => setLogged(!logged)} style={s.card}>
          <Text style={s.heading}>{logged ? 'Undo sample log' : 'Log a sample dose'}</Text>
          <Text style={s.body}>Oct 22 · {logged ? 'Logged' : 'Sample medication'}</Text>
        </Pressable>
      )}
      {tab === 'Log' && (
        <Pressable accessibilityRole="button" onPress={() => setWeighed(!weighed)} style={s.card}>
          <Text style={s.heading}>{weighed ? 'Undo sample weight' : 'Log a sample weight'}</Text>
          <Text style={s.body}>Oct 22 · 183.1 lb</Text>
        </Pressable>
      )}
      {(tab === 'Today' || tab === 'Log') && (
        <>
          <View style={s.card}>
            <Text style={s.label}>DAILY CHECK-IN</Text>
            <Text style={s.heading}>How’s your energy?</Text>
            <View style={s.row}>
              {['Low', 'Medium', 'High'].map((m) => (
                <Pressable
                  key={m}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: energy === m }}
                  onPress={() => setEnergy(m)}
                  style={[p.choice, { backgroundColor: '#EBF1E9' }, energy === m && p.selected]}
                >
                  <Text style={[p.text, energy === m && { color: 'white' }]}>{m}</Text>
                </Pressable>
              ))}
            </View>
            {(!!energy || logged || weighed) && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setTab('Journal')}
                style={p.link}
              >
                <Text style={s.link}>See sample history →</Text>
              </Pressable>
            )}
          </View>
        </>
      )}
      {tab === 'Progress' && (
        <>
          <ProgressCard weights={weights} doses={doses} now={now} startWeight={185} />
          <WeekStory entries={[weights, doses, checks, now]} />
          <Text style={s.body}>These fictional weights don’t represent expected results.</Text>
        </>
      )}
      {tab === 'Journal' && (
        <>
          <Text style={s.heading}>Sample history</Text>
          {[
            ['Oct 22', ...history],
            ['Oct 19', 'Medication logged'],
            ['Oct 18', 'Energy · Medium'],
            ['Oct 15', 'Weight · 184.0 lb'],
            ['Oct 8', 'Weight · 183.6 lb'],
            ['Oct 1', 'Weight · 185.0 lb'],
          ].map(([date, ...entries]) => (
            <View key={date} style={s.card}>
              <Text style={s.heading}>{date}</Text>
              {entries.map(e => (
                <View key={e} style={p.entry}>
                  <RecordSummary kind={e.startsWith('Weight') ? 'Weight' : e.startsWith('Meal') ?
                    'Meal' : e.startsWith('Energy') ? 'Check-in' : 'Medication'}
                    value={e.replace(/^(Weight|Meal) · /, '')} />
                </View>
              ))}
            </View>
          ))}
        </>
      )}

      {tab === 'You' && (
        <View style={s.card}>
          <Text style={s.heading}>Your personal journal</Text>
          <Text style={s.body}>
            With a subscription you can record your own doses, weight and check-ins, track water,
            protein and waist measurements, customize Today and prepare appointment summaries.
          </Text>
          <Pressable
            style={p.link}
            accessibilityRole="button"
            onPress={() => {
              setFood(fresh());
              setLogged(false);
              setWeighed(false);
              setEnergy('');
              setTab('Today');
            }}
          >
            <Text style={s.link}>Reset sample journal</Text>
          </Pressable>
        </View>
      )}
      {tab === 'You' && (
        <>
          <Pressable accessibilityRole="button" onPress={onSubscribe} style={s.primary}>
            <Text style={s.white}>See subscription plans</Text>
          </Pressable>
          {onArchive && (
            <Pressable accessibilityRole="button" style={p.link} onPress={onArchive}>
              <Text style={s.link}>View my existing records</Text>
            </Pressable>
          )}
        </>
      )}
    </Dashboard>
  );
}
const p = StyleSheet.create({
  choice: {
    flexGrow: 1,
    flexBasis: 76,
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
    borderRadius: 14,
  },
  selected: { backgroundColor: pine },
  text: { fontSize: 15, fontWeight: '600', color: ink },
  light: {
    backgroundColor: '#FFDFBE',
    alignSelf: 'flex-start',
    borderRadius: 14,
    padding: 14,
    minHeight: 48,
  },
  entry: {paddingTop:12, borderTopWidth:1, borderColor:'#E7E5DA'},
  link: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
});
