import { requireOptionalNativeModule } from 'expo';
export const nativeJournal = requireOptionalNativeModule<{
  latestWeight(): Promise<{ weight?: number; time?: number }>;
  chooseBackup(): Promise<string | null>;
  feedback(): Promise<void>;
  pdf(html: string): Promise<string>;
}>('JournalNative');
