import { nativeJournal } from '../lib/nativeJournal';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  DASHBOARD_SECTIONS,
  INVENTORY_UNITS,
  parseQuantity,
  type InventoryItem,
  type InventoryUnit,
  type Section,
} from '../lib/organization';
import { saveInventory, deleteInventory, saveHiddenSections } from '../store/organization';
import { shareAppointmentReport } from '../store/report';

type Props = {
  mode: 'inventory' | 'preferences' | 'report';
  items: InventoryItem[];
  hidden: Section[];
  onClose: () => void;
  onRefresh: () => Promise<void>;
};
export default function OrganizationSheet({ mode, items, hidden, onClose, onRefresh }: Props) {
  const [editing, setEditing] = useState(false);
  const [id, setId] = useState<number | undefined>();
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<InventoryUnit>('Pens');
  const [confirm, setConfirm] = useState(false);
  const [sections, setSections] = useState(hidden);
  const [days, setDays] = useState<30 | 90>(30);
  const [notes, setNotes] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  const close = () => {
    if (!lock.current) onClose();
  };
  const run = async (work: () => Promise<void>, refresh = true) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage('');
    try {
      await work();
      if (refresh) {
        setEditing(false);
        setConfirm(false);
        try {
          await onRefresh();
        } catch {
          setMessage('Saved, but the dashboard could not refresh. Reopen the app.');
          return;
        }
      } else setMessage('Share sheet closed.');
    } catch {
      setMessage('Could not complete the action. Check your records and try again.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const begin = (item?: InventoryItem) => {
    setId(item?.id);
    setName(item?.name ?? '');
    setQuantity(item ? String(item.quantity) : '');
    setUnit(item?.unit ?? 'Pens');
    setConfirm(false);
    setMessage('');
    setEditing(true);
  };

  const choice = (label: string, selected: boolean, fn: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      disabled={busy}
      onPress={fn}
      style={[s.chip, selected && s.selected]}
    >
      <Text style={selected ? s.white : s.label}>{label}</Text>
    </Pressable>
  );
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
        <Text style={s.eyebrow}>YOUR JOURNAL</Text>
        <Text style={s.title}>
          {mode === 'inventory'
            ? 'Medication inventory'
            : mode === 'preferences'
              ? 'Make it yours'
              : 'Appointment summary'}
        </Text>
        {!!message && (
          <Text accessibilityRole="alert" style={s.body}>
            {message}
          </Text>
        )}
        {mode === 'inventory' && (
          <>
            <Text style={s.body}>
              Manually record supplies on hand. Counts do not automatically change when you log a
              dose and are not a dosing or refill recommendation.
            </Text>
            {!editing ? (
              <>
                {items.map((item) => (
                  <Pressable
                    disabled={busy}
                    key={item.id}
                    onPress={() => begin(item)}
                    style={s.card}
                  >
                    <Text style={s.heading}>{item.name}</Text>
                    <Text style={s.body}>
                      {item.quantity} {item.unit.toLowerCase()} · Updated{' '}
                      {new Date(item.updatedAt).toLocaleDateString()}
                    </Text>
                    <Text style={s.link}>Edit count</Text>
                  </Pressable>
                ))}
                {!items.length && <Text style={s.body}>No supplies recorded.</Text>}
                {<SheetAction busy={busy} label={'Add inventory item'} onPress={() => begin()} />}
              </>
            ) : (
              <>
                <Text style={s.label}>Item name</Text>
                <TextInput
                  accessibilityLabel="Item name"
                  value={name}
                  onChangeText={setName}
                  editable={!busy}
                  maxLength={80}
                  style={s.input}
                  placeholder="Medication or package name"
                />
                <Text style={s.label}>Quantity on hand</Text>
                <TextInput
                  accessibilityLabel="Quantity on hand"
                  value={quantity}
                  onChangeText={setQuantity}
                  editable={!busy}
                  keyboardType="number-pad"
                  style={s.input}
                />
                <View style={s.row}>
                  {INVENTORY_UNITS.map((u) => choice(u, unit === u, () => setUnit(u)))}
                </View>
                {
                  <SheetAction
                    busy={busy}
                    label={busy ? 'Working…' : 'Save count'}
                    onPress={() => {
                      const n = parseQuantity(quantity);
                      if (n === null || !name.trim()) {
                        setMessage('Enter a name and a whole-number count.');
                        return;
                      }
                      void run(() => saveInventory({ id, name, quantity: n, unit }));
                    }}
                  />
                }
                {id !== undefined && (
                  <SheetAction
                    busy={busy}
                    label={confirm ? 'Confirm deletion' : 'Delete item'}
                    onPress={() => {
                      if (confirm) {
                        void run(() => deleteInventory(id));
                      } else setConfirm(true);
                    }}
                    danger={true}
                  />
                )}
                {
                  <SheetAction
                    busy={busy}
                    label={'Back to inventory'}
                    onPress={() => {
                      setEditing(false);
                      setConfirm(false);
                    }}
                  />
                }
              </>
            )}
          </>
        )}
        {mode === 'preferences' && (
          <>
            <Text style={s.body}>
              Choose the cards on your Today screen. Hiding a card does not delete its history or
              disable scheduled reminders. Medication logging and access to settings always remain
              available.
            </Text>
            {DASHBOARD_SECTIONS.map(([section, label]) =>
              choice(label, !sections.includes(section), () =>
                setSections((old) =>
                  old.includes(section) ? old.filter((x) => x !== section) : [...old, section],
                ),
              ),
            )}
            {
              <SheetAction
                busy={busy}
                label={'Save dashboard'}
                onPress={() => {
                  void run(() => saveHiddenSections(sections));
                }}
              />
            }
            {<SheetAction busy={busy} label={'Show all cards'} onPress={() => setSections([])} />}
          </>
        )}
        {mode === 'report' && (
          <>
            <Text style={s.body}>
              Prepare a shareable document of your recorded medication, weight, meals and check-ins. The
              report is generated on this device. Choose a trusted destination.
            </Text>
            <View style={s.row}>
              {([30, 90] as const).map((d) => choice(d + ' days', days === d, () => setDays(d)))}
            </View>
            {choice('Include personal notes', notes, () => setNotes((v) => !v))}
            <Text style={s.body}>
              Personal notes are excluded by default. The report includes other sensitive health
              information.{' '}
              {nativeJournal
                ? 'A PDF will be created on this device.'
                : 'This build shares HTML. Print it to PDF in a compatible app.'}
            </Text>
            {
              <SheetAction
                busy={busy}
                label={
                  busy ? 'Preparing…' : nativeJournal ? 'Share PDF' : 'Share appointment summary'
                }
                onPress={() => {
                  void run(() => shareAppointmentReport(days, notes), false);
                }}
              />
            }
          </>
        )}
        <Pressable disabled={busy} onPress={close}>
          <Text style={s.link}>Done</Text>
        </Pressable>
      </ScrollView>
    </Modal>
  );
}
const s = StyleSheet.create({
  container: {
    padding: 24,
    paddingTop: 44,
    paddingBottom: 48,
    gap: 16,
    backgroundColor: '#F5F6F0',
    flexGrow: 1,
  },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, color: '#46645A' },
  title: { fontSize: 30, color: '#173D32', fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '700', color: '#173D32' },
  body: { color: '#53645C', lineHeight: 20 },
  label: { color: '#173D32', fontWeight: '600' },
  card: { padding: 16, borderRadius: 18, backgroundColor: 'white', gap: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#BCCBC2',
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'white',
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#BCCBC2',
    borderRadius: 14,
    backgroundColor: 'white',
  },
  selected: { backgroundColor: '#176B55' },
  button: { padding: 15, borderRadius: 15, backgroundColor: '#176B55' },
  danger: { backgroundColor: '#A12822' },
  white: { color: 'white', fontWeight: '700', textAlign: 'center' },
  link: { color: '#176B55', fontWeight: '700', paddingVertical: 10 },
});

function SheetAction({
  busy,
  label,
  onPress,
  danger = false,
}: {
  busy: boolean;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={onPress}
      style={[s.button, danger && s.danger, busy && { opacity: 0.5 }]}
    >
      <Text style={s.white}>{label}</Text>
    </Pressable>
  );
}
