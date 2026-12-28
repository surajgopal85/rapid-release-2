import { useRef, useState } from 'react';
import { Modal, View, Text, TextInput, Pressable, StyleSheet } from 'react-native';

import { parseWeight } from '../lib/validation';

export default function WeightEntry({
  visible,
  onClose,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: (weightLb: number) => Promise<void>;
}) {
  const [value, setValue] = useState('');

  const lock = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const close = () => {
    if (lock.current) return;
    setValue('');
    setError('');
    onClose();
  };
  const save = async () => {
    if (lock.current) return;
    const weight = parseWeight(value);
    if (weight === null) {
      setError('Enter a weight above zero and up to 2,000 lb.');
      return;
    }
    lock.current = true;
    setSaving(true);
    setError('');
    try {
      await onSave(weight);
      setValue('');
     } catch (err) {
      setError(err instanceof Error && err.message==='Duplicate weight'?'That weight was just recorded. Check your history.':'Could not save weight. Please try again.');
    } finally {
      lock.current = false;
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <View style={styles.container}>
        <Text style={styles.title}>Today’s weight</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="0.0"
            keyboardType="decimal-pad"
            value={value}
            onChangeText={setValue}
            editable={!saving}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={save}
          />
          <Text style={styles.unit}>lb</Text>
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Pressable style={styles.button} onPress={save} disabled={saving}>
          <Text style={styles.buttonText}>{saving ? 'Saving…' : 'Save weight'}</Text>
        </Pressable>
        <Pressable onPress={close} disabled={saving}>
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 48, gap: 18 },
  error: { color: '#B42318', textAlign: 'center' },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  input: {
    borderWidth: 1, borderColor: '#0E7C66', borderRadius: 10,
    padding: 16, fontSize: 32, fontWeight: '700', minWidth: 160, textAlign: 'center',
  },
  unit: { fontSize: 20, color: '#666' },
  button: { backgroundColor: '#0E7C66', borderRadius: 8, padding: 16 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '700', fontSize: 16 },
  cancel: { textAlign: 'center', color: '#888', fontSize: 15 },
});
