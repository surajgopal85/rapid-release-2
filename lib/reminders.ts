import { IosAuthorizationStatus } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
export const JOURNAL_REMINDER = typeof __DEV__ !== 'undefined' && __DEV__ ? 'journal-reminder-dev' : 'journal-reminder-v1';
export async function cancelJournalReminder() {
  if (Platform.OS === 'ios') await Notifications.cancelScheduledNotificationAsync(JOURNAL_REMINDER);
}
export async function reminderIsScheduled() {
  if (Platform.OS !== 'ios') return false;
  return (await Notifications.getAllScheduledNotificationsAsync()).some(
    (n) => n.identifier === JOURNAL_REMINDER,
  );
}
export async function setJournalReminder(hour: number, minute: number, weekday: number | null) {
  if (Platform.OS !== 'ios') throw new Error('Unavailable platform');
  if (
    !Number.isInteger(hour) ||
    hour < 0 ||
    hour > 23 ||
    !Number.isInteger(minute) ||
    minute < 0 ||
    minute > 59 ||
    (weekday !== null && (!Number.isInteger(weekday) || weekday < 1 || weekday > 7))
  )
    throw new Error('Invalid reminder');
  let permission = await Notifications.getPermissionsAsync();
  const allowed = () =>
    permission.granted || permission.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  if (!allowed()) permission = await Notifications.requestPermissionsAsync();
  if (!allowed()) throw new Error('Permission not granted');
  const trigger: Notifications.SchedulableNotificationTriggerInput =
    weekday === null
      ? { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute }
      : { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, hour, minute, weekday };
  // iOS replaces the pending request with this identifier in one operation.
  await Notifications.scheduleNotificationAsync({
    identifier: JOURNAL_REMINDER,
    content: { title: 'Journal reminder', body: 'Open your journal when you have a moment.' },
    trigger,
  });
}

export async function readSchedule() {
  if (Platform.OS !== 'ios') return null;
  const request = (await Notifications.getAllScheduledNotificationsAsync()).find(
    (n) => n.identifier === JOURNAL_REMINDER,
  );
  if (!request) return null;
  const t = request.trigger;
  if (!t || !('dateComponents' in t)) return { time: null, day: null };
  const { hour, minute, weekday } =
    t.dateComponents as Notifications.CalendarNotificationTrigger['dateComponents'];
  return {
    time:
      hour == null || minute == null
        ? null
        : [hour, minute].map((n) => String(n).padStart(2, '0')).join(':'),
    day: weekday ?? null,
  };
}
