import {removeBackup} from './backup';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { getDb } from './db';
import { loadDoses } from './doses';
import { loadWeights } from './weights';
import { loadProfile } from './profile';
import { cancelJournalReminder } from '../lib/reminders';
import { loadCheckIns } from './checkins';
import { loadInventory } from './organization';
import { removeReportFile } from './report';
import { csvRows } from '../lib/records';

import {loadFood} from './nourish';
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
  const checkins = await loadCheckIns();
  const inventory = await loadInventory();
  const rows: (string | number | null)[][] = [
    ['record_type','id','timestamp_utc','medication','form','brand','dose_mg','weight_lb','schedule_day','goal','local_day','appetite_1_to_5','energy_1_to_5','symptoms','notes','injection_site','inventory_name','inventory_quantity','inventory_unit','water_ml','protein_g','waist_cm','fiber_g','kcal','sleep_hours','mood_1_to_5','meal','comfort','energy_after'],
  ];
  if (profile) rows.push(['current_profile',1,'',profile.medication,profile.form,profile.brand,profile.doseMg,profile.startWeightLb,profile.scheduleDay,profile.goal]);
  for (const d of doses) rows.push(['dose',d.id,d.takenAt,d.medication,d.form,d.brand,d.doseMg,null,null,null,null,null,null,null,null,d.site]);
  for (const w of weights) rows.push(['weight',w.id,w.loggedAt,null,null,null,null,w.weightLb,null,null]);
  for (const row of rows.slice(1)) while (row.length < 16) row.push(null);
  for (const c of checkins) rows.push(['checkin',null,c.recordedAt,null,null,null,null,null,null,null,c.day,c.appetite,c.energy,c.symptoms.join('; '),c.notes,null,null,null,null,c.waterMl??null,c.proteinG??null,c.waistCm??null,c.fiberG??null,c.calories??null,c.sleepHours??null,c.mood??null]);
  for (const item of inventory) rows.push(['inventory',item.id,item.updatedAt,null,null,null,null,null,null,null,null,null,null,null,null,null,item.name,item.quantity,item.unit]);
  for (const row of rows.slice(1)) while (row.length < rows[0].length) row.push(null);
  for(const l of (await loadFood()).logs) {
    const row=Array(rows[0].length).fill(null);
    row[0]='meal'; row[10]=l.day; row[26]=l.name; row[27]=l.rating; row[28]=l.energy;
    rows.push(row);
  }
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
  await removeReportFile();
  await removeBackup();
  await cancelJournalReminder();
  const db = await getDb();
  // UI serializes mutations. All stores use this one handle.
  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM nourish; DELETE FROM doses; DELETE FROM weights; DELETE FROM checkins; DELETE FROM inventory; DELETE FROM dashboard_preferences; DELETE FROM profile; DELETE FROM sqlite_sequence WHERE name IN (\'doses\',\'weights\',\'inventory\');');
  });
}
