import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { getDb } from './db';
import { loadDoses } from './doses';
import { loadWeights } from './weights';
import { loadProfile } from './profile';
import { csvRows } from '../lib/records';

const exportFile = () => new File(Paths.cache, 'glp1-history.csv');
export async function removeExportFile() {
  if (Platform.OS === 'web') return;
  const file = exportFile();
  if (file.exists) await file.delete();
}
export async function exportHistory() {
  if (Platform.OS === 'web' || !(await Sharing.isAvailableAsync())) throw new Error('File sharing unavailable');
  await removeExportFile();
  const profile = await loadProfile();
  const doses = await loadDoses();
  const weights = await loadWeights();
  const rows: (string | number | null)[][] = [
    ['record_type','id','timestamp_utc','medication','form','brand','dose_mg','weight_lb','schedule_day','goal'],
  ];
  if (profile) rows.push(['current_profile',1,'',profile.medication,profile.form,profile.brand,profile.doseMg,profile.startWeightLb,profile.scheduleDay,profile.goal]);
  for (const d of doses) rows.push(['dose',d.id,d.takenAt,d.medication,d.form,d.brand,d.doseMg,null,null,null]);
  for (const w of weights) rows.push(['weight',w.id,w.loggedAt,null,null,null,null,w.weightLb,null,null]);
  const file = exportFile();
  try {
    file.create();
    await file.write(csvRows(rows));
    await Sharing.shareAsync(file.uri,{mimeType:'text/csv',dialogTitle:'Share your health records'});
  } finally {
    // The user controls copies created in other apps. Never upload automatically.
    await removeExportFile();
  }
}
export async function deleteLocalData() {
  // A failed cache cleanup must not be reported as a successful full reset.
  await removeExportFile();
  const db = await getDb();
  // UI serializes mutations. All stores use this one handle.
  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM doses; DELETE FROM weights; DELETE FROM profile; DELETE FROM sqlite_sequence WHERE name IN (\'doses\',\'weights\');');
  });
}
