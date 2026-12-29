import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { journal as j } from './JournalDesign';
import { nativeJournal } from '../lib/nativeJournal';
import { logWeight, loadWeights } from '../store/weights';
import { parseBackup, restore, shareBackup } from '../store/backup';
import { validWeight } from '../lib/validation';
type Action = { label: string; detail: string; save: () => Promise<void> };
export default function DeviceTools({
  refresh,
  empty,
}: {
  refresh: () => Promise<void>;
  empty: boolean;
}) {
  const [action, setAction] = useState<Action | null>(null);
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const device = nativeJournal;
  if (!device) return null;
  const run = async (work: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage('');
    setAction(null);
    try {
      await work();
    } catch {
      setMessage(
        'Could not complete this action. Check permissions or the selected file and try again.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const weight = async () => {
    const { time, weight } = await device.latestWeight();
    if (!time || weight == null || !validWeight(weight) || time > Date.now()) {
      setMessage('No readable recent weight. Check Apple Health access.');
      return;
    }
    const lb = Math.round(weight * 100) / 100;
    if (
      (await loadWeights()).some(
        (w) => Math.abs(Date.parse(w.loggedAt) - time) < 60000 && Math.abs(w.weightLb - lb) < 0.01,
      )
    ) {
      setMessage('This weight is already in your journal.');
      return;
    }
    setAction({
      label: 'Import weight',
      detail: lb + ' lb · ' + new Date(time).toLocaleString(),
      save: async () => {
        await logWeight(lb, new Date(time).toISOString());
      },
    });
  };
  const pick = async () => {
    const text = await device.chooseBackup();
    if (!text) return;
    const b = parseBackup(text);
    setAction({
      label: 'Restore journal',
      detail:
        b.doses.length +
        ' dose logs · ' +
        b.weights.length +
        ' weights · ' +
        b.checkins.length +
        ' check-ins. This replaces your plan, food preferences, favorites, groceries and dashboard preferences. Reminders stay unchanged.',
      save: () => restore(text),
    });
  };
  const button = (label: string, work: () => Promise<void>) => (
    <Pressable
      disabled={busy}
      accessibilityRole="button"
      style={{ paddingVertical: 10 }}
      onPress={() => void run(work)}
    >
      <Text style={j.link}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={j.card}>
      <Text style={j.label}>ON THIS IPHONE</Text>
      {action ? (
        <>
          <Text style={j.heading}>{action.label}?</Text>
          <Text style={j.body}>{action.detail}</Text>
          {button(action.label, async () => {
            await action.save();
            try {
              await refresh();
              setMessage('Saved to your journal.');
            } catch {
              setMessage('Saved. Reopen the app to refresh.');
            }
          })}
          {button('Cancel', async () => {})}
        </>
      ) : (
        <>
          <Text style={j.heading}>Apple Health</Text>
          <Text style={j.body}>
            Review your latest weight before importing it. No automatic sync or writes to Health.
          </Text>
          {button('Review latest weight', weight)}
          <Text style={j.heading}>Journal backup</Text>
          <Text style={j.body}>
            An unencrypted JSON file includes your health history, meals, food preferences, notes, plan, inventory and
            preferences. Save it only to a private location. Reminders and subscriptions are
            excluded.
          </Text>
          {button('Save a backup', shareBackup)}
          {empty ? (
            button('Choose a backup to restore', pick)
          ) : (
            <Text style={j.body}>
              Restore is available only in a journal without entries or inventory.
            </Text>
          )}
        </>
      )}
      {!!message && (
        <Text accessibilityLiveRegion="polite" style={j.body}>
          {message}
        </Text>
      )}
    </View>
  );
}
