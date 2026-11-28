import { useState } from 'react';
import { Modal, View, Text, TextInput, Pressable, StyleSheet } from 'react-native';

export default function WeightEntry({
  visible,
  onClose,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: (weightLb: number) => void;
}) {
  const [value, setValue] = useState('');

  const save = () => {
    const w = parseFloat(value);
    if (!w) return;
    onSave(w);
    setValue('');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <Text style={styles.title}>Today's weight</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="0.0"
            keyboardType="decimal-pad"
            value={value}
            onChangeText={setValue}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={save}
          />
          <Text style={styles.unit}>lb</Text>
        </View>
        <Pressable style={styles.button} onPress={save}>
          <Text style={styles.buttonText}>Save weight</Text>
        </Pressable>
        <Pressable onPress={onClose}>
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 48, gap: 18 },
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
