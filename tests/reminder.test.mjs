import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

test('daily and weekly reminders prefill, replace in place and never include health data', async () => {
  const code = ts.transpileModule(readFileSync('lib/reminders.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const pending = new Map(),
    api = {};
  const notifications = {
    SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly' },
    getPermissionsAsync: async () => ({ granted: true }),
    scheduleNotificationAsync: async (r) =>
      pending.set(r.identifier, { ...r, trigger: { type: 'calendar', dateComponents: r.trigger } }),
    getAllScheduledNotificationsAsync: async () => [...pending.values()],
    cancelScheduledNotificationAsync: async (id) => pending.delete(id),
  };
  new Function('exports', 'require', code)(api, (id) =>
    id === 'react-native' ? { Platform: { OS: 'ios' } } : notifications,
  );
  assert.equal(await api.readSchedule(), null);
  await api.setJournalReminder(0, 5, null);
  assert.deepEqual(await api.readSchedule(), { time: '00:05', day: null });
  await api.setJournalReminder(21, 15, 7);
  assert.deepEqual(await api.readSchedule(), { time: '21:15', day: 7 });
  assert.equal(pending.size, 1);
  assert.deepEqual(pending.get(api.JOURNAL_REMINDER).content, {
    title: 'Journal reminder',
    body: 'Open your journal when you have a moment.',
  });
  await assert.rejects(api.setJournalReminder(24, 0, null));
  notifications.scheduleNotificationAsync = async () => {
    throw Error('unavailable');
  };
  await assert.rejects(api.setJournalReminder(12, 0, 2));
  assert.deepEqual(await api.readSchedule(), { time: '21:15', day: 7 });
  await api.cancelJournalReminder();
  assert.equal(await api.readSchedule(), null);
});
