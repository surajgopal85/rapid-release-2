import {loadFood} from './nourish';
import { nativeJournal } from '../lib/nativeJournal';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { loadProfile } from './profile';
import { loadDoses } from './doses';
import { loadWeights } from './weights';
import { loadCheckIns } from './checkins';
import { buildAppointmentReport } from '../lib/report';

const reportFile = () => new File(Paths.cache, 'appointment-summary.html');
export async function removeReportFile() {
  if (Platform.OS === 'web') return;
  const pdf = new File(Paths.cache, 'appointment-summary.pdf');
  if (pdf.exists) await pdf.delete();
  const file = reportFile();
  if (file.exists) await file.delete();
}
export async function appointmentHtml(days: 30 | 90, includeNotes: boolean) {
  return buildAppointmentReport({
    meals:(await loadFood()).logs,
    profile: await loadProfile(),
    doses: await loadDoses(),
    weights: await loadWeights(),
    checkins: await loadCheckIns(),
    days,
    includeNotes,
  });
}
export async function shareAppointmentReport(days: 30 | 90, includeNotes: boolean) {
  if (Platform.OS === 'web' || !(await Sharing.isAvailableAsync()))
    throw new Error('Sharing unavailable');
  await removeReportFile();
  const html = await appointmentHtml(days, includeNotes),
    file = reportFile();
  try {
    if (nativeJournal) {
      const uri = await nativeJournal.pdf(html);
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: 'Share appointment PDF',
      });
      return;
    }
    file.create();
    await file.write(html);
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/html',
      UTI: 'public.html',
      dialogTitle: 'Share appointment summary',
    });
  } finally {
    await removeReportFile();
  }
}
