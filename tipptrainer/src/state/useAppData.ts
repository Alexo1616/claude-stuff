import { createContext, useContext } from 'react';
import type { CustomText, SessionRecord, Settings } from '../core/types';
import type { PracticeRequest } from '../core/practice';
import type { AppData } from '../storage/repository';

export interface AppDataApi {
  data: AppData;
  saveError: boolean;
  updateSettings: (patch: Partial<Settings>) => void;
  addSession: (session: SessionRecord) => void;
  saveText: (text: CustomText) => void;
  deleteText: (id: string) => void;
  importData: (imported: AppData, mode: 'merge' | 'replace') => void;
  resetAll: () => Promise<void>;
  /** Übung aus einer anderen Ansicht anfordern (z. B. „Üben" bei einem Text). */
  pendingPractice: PracticeRequest | null;
  requestPractice: (req: PracticeRequest | null) => void;
}

export const AppDataContext = createContext<AppDataApi | null>(null);

export function useAppData(): AppDataApi {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData muss innerhalb von AppDataProvider verwendet werden');
  return ctx;
}
