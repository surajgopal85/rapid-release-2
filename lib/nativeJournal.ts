import { requireOptionalNativeModule } from 'expo';
export const nativeJournal = requireOptionalNativeModule<{ pdf(html: string): Promise<string> }>(
  'JournalNative',
);
