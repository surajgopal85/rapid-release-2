import {journal as j,Masthead,RecordSummary} from './JournalDesign';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { loadProfile, type Profile } from '../store/profile';
import { loadDoses, deleteDose, type Dose } from '../store/doses';
import { loadWeights, deleteWeight, type WeightEntry } from '../store/weights';
import { loadCheckIns, deleteCheckIn, type CheckIn } from '../store/checkins';
import { cancelJournalReminder } from '../lib/reminders';
import { loadInventory, deleteInventory } from '../store/organization';
import type { InventoryItem } from '../lib/organization';
import { exportHistory, deleteLocalData } from '../store/data';

export default function Archive({
  onReset,
  onSubscribe,
  onPreview,
}: {
  onReset: () => void;
  onSubscribe: () => void;
  onPreview: () => void;
}) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [doses, setDoses] = useState<Dose[]>([]);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState('');
  const lock = useRef(false);
  const refresh = useCallback(async () => {
    setProfile(await loadProfile());
    setDoses(await loadDoses());
    setWeights(await loadWeights());
    setCheckins(await loadCheckIns());
    setInventory(await loadInventory());
  }, []);
  useEffect(() => {
    void Promise.resolve()
      .then(refresh)
      .catch(() => setNotice('Could not load all records. Retry.'));
  }, [refresh]);
  const run = async (work: () => Promise<void>, reload = true) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice('');
    try {
      await work();
      setConfirm('');
      if (reload) await refresh();
    } catch {
      setNotice('Could not complete the action. Check your history and try again.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.container}>
      <Masthead tag="HISTORY"/><Text style={s.title}>Your records</Text>
      <Text style={s.body}>
        Read, export or delete your records without a subscription. Subscribe to resume tracking and
        editing.
      </Text>
      {<ArchiveAction busy={busy} label={'See subscription plans'} onPress={onSubscribe} />}
      <Pressable disabled={busy} accessibilityRole="button" onPress={onPreview}
        style={{backgroundColor:'#FFBF86', borderWidth:1,borderColor:'#BD723F', borderRadius:16, padding:16, alignItems:'center'}}>
        <Text style={{fontWeight:'700',color:'#103D34'}}>← Back to Today · Sample journal</Text>
      </Pressable>
      {!!notice && <Text style={s.notice}>{notice}</Text>}
      {
        <ArchiveAction
          busy={busy}
          label={'Refresh history'}
          onPress={() => {
            void run(refresh, false);
          }}
        />
      }
      {profile && (
        <View style={s.card}>
          <Text style={s.heading}>Recorded plan</Text>
          <Text style={s.body}>
            {profile.brand} · {profile.medication} · {profile.form}
          </Text>
          <Text style={s.body}>
            {profile.doseMg} mg · {profile.scheduleDay} · Starting weight {profile.startWeightLb} lb
          </Text>
        </View>
      )}
      <Text style={s.heading}>Medication history ({doses.length})</Text>
      {doses.map((d) => (
        <View key={d.id} style={s.card}>
          <RecordSummary kind="Medication" value={(d.brand ?? "Medication unknown") + " · " + d.doseMg + " mg"} at={d.takenAt} detail={d.site ?? undefined} />
          {
            <ArchiveAction
              busy={busy}
              label={confirm === 'd' + d.id ? 'Confirm permanent deletion' : 'Delete record'}
              onPress={() => {
                if (confirm === 'd' + d.id) {
                  void run(() => deleteDose(d.id));
                } else setConfirm('d' + d.id);
              }}
            />
          }
        </View>
      ))}
      <Text style={s.heading}>Weight history ({weights.length})</Text>
      {weights.map((w) => (
        <View key={w.id} style={s.card}>
          <RecordSummary kind="Weight" value={w.weightLb + " lb"} at={w.loggedAt} />
          {
            <ArchiveAction
              busy={busy}
              label={confirm === 'w' + w.id ? 'Confirm permanent deletion' : 'Delete record'}
              onPress={() => {
                if (confirm === 'w' + w.id) {
                  void run(() => deleteWeight(w.id));
                } else setConfirm('w' + w.id);
              }}
            />
          }
        </View>
      ))}
      <Text style={s.heading}>Check-ins ({checkins.length})</Text>
      {checkins.map((c) => (
        <View key={c.day} style={s.card}>
          <RecordSummary kind="Check-in" value={c.day}
            detail={`Appetite ${c.appetite ?? '—'} · Energy ${c.energy ?? '—'}`} />
          <Text style={s.body}>{c.symptoms.join(', ') || 'No symptoms recorded'}</Text>
          {c.waterMl!=null&&<Text style={s.body}>Water · {c.waterMl} mL</Text>}
          {c.proteinG!=null&&<Text style={s.body}>Protein · {c.proteinG} g</Text>}
          {c.waistCm!=null&&<Text style={s.body}>Waist · {c.waistCm} cm</Text>}
          {!!c.notes && <Text style={s.body}>{c.notes}</Text>}
          {
            <ArchiveAction
              busy={busy}
              label={confirm === 'c' + c.day ? 'Confirm permanent deletion' : 'Delete record'}
              onPress={() => {
                if (confirm === 'c' + c.day) {
                  void run(() => deleteCheckIn(c.day));
                } else setConfirm('c' + c.day);
              }}
            />
          }
        </View>
      ))}
      <Text style={s.heading}>Inventory ({inventory.length})</Text>
      {inventory.map((item) => (
        <View key={item.id} style={s.card}>
          <RecordSummary kind="Inventory" value={item.name} at={item.updatedAt} detail={item.quantity + " " + item.unit.toLowerCase()} />
          {
            <ArchiveAction
              busy={busy}
              label={confirm === 'i' + item.id ? 'Confirm permanent deletion' : 'Delete record'}
              onPress={() => {
                if (confirm === 'i' + item.id) {
                  void run(() => deleteInventory(item.id));
                } else setConfirm('i' + item.id);
              }}
            />
          }
        </View>
      ))}
      <Text style={s.body}>CSV includes sensitive records. Share only with a trusted destination.</Text>
      {
        <ArchiveAction
          busy={busy}
          label={'Turn off journal reminder'}
          onPress={() => {
            void run(async () => {
              await cancelJournalReminder();
              setNotice('Reminder turned off.');
            }, false);
          }}
        />
      }
      {
        <ArchiveAction
          busy={busy}
          label={'Export CSV'}
          onPress={() => {
            void run(exportHistory, false);
          }}
        />
      }
      <Text style={s.body}>
        Local deletion does not remove external copies or cancel Apple subscriptions.
      </Text>
      {
        <ArchiveAction
          busy={busy}
          label={
            confirm === 'all' ? 'Confirm deletion of all local records' : 'Delete all local records'
          }
          onPress={() => {
            if (confirm === 'all') {
              void run(async () => {
                await deleteLocalData();
                onReset();
              }, false);
            } else setConfirm('all');
          }}
        />
      }
      {!!confirm && (
        <ArchiveAction busy={busy} label={'Cancel deletion'} onPress={() => setConfirm('')} />
      )}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  container:j.page, title:j.title, heading:j.heading, body:j.body, card:j.card,
  link:{...j.link,paddingVertical:12,minHeight:44},
  notice: { color: '#A12822' },
});

function ArchiveAction({ busy, label, onPress }: { busy: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" disabled={busy} onPress={onPress}>
      <Text style={[s.link, /^(Delete|Confirm permanent|Confirm deletion)/.test(label) &&
        {color:'#9B413B',fontSize:14,borderTopWidth:1,borderColor:'#EFE6DD'}]}>{label}</Text>
    </Pressable>
  );
}
