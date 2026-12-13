import type { ErrorMode, FinishReason, KeyStat } from './typingEngine';
import type { PracticeRequest } from './practice';

/** Herkunft eines Übungstextes. Ein späteres Lektionssystem ergänzt hier `lesson`. */
export type SourceKind = 'library' | 'custom' | 'random' | 'weakness';

export interface SessionRecord {
  id: string;
  /** ISO-Zeitstempel des Übungsendes. */
  date: string;
  durationMs: number;
  source: SourceKind;
  textId: string | null;
  title: string;
  layoutId: string;
  errorMode: ErrorMode;
  finishReason: FinishReason;
  chars: number;
  keystrokes: number;
  errors: number;
  cpm: number;
  wpm: number;
  accuracy: number;
  /** Statistik pro erwartetem Zeichen. */
  keyStats: Record<string, KeyStat>;
  /** Wörter mit mindestens einem Fehler (normalisiert). */
  errorWords: string[];
}

export interface CustomText {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryText {
  id: string;
  title: string;
  author: string;
  year: string;
  content: string;
}

export type ThemeSetting = 'system' | 'light' | 'dark';
export type FontFamilySetting = 'mono' | 'sans';

export interface TextOptions {
  punctuation: boolean;
  numbers: boolean;
  lowercase: boolean;
  splitSections: boolean;
  /** Ungefähre Abschnittslänge in Zeichen. */
  sectionLength: number;
}

export interface Settings {
  theme: ThemeSetting;
  fontSize: number;
  fontFamily: FontFamilySetting;
  showKeyboard: boolean;
  showHands: boolean;
  errorMode: ErrorMode;
  sound: boolean;
  language: 'de';
  layoutId: string;
  textOptions: TextOptions;
  /** Zuletzt gewählte Übung, um die Auswahl wiederherzustellen. */
  lastPractice: PracticeRequest | null;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  fontSize: 28,
  fontFamily: 'mono',
  showKeyboard: true,
  showHands: true,
  errorMode: 'correct',
  sound: false,
  language: 'de',
  layoutId: 'de-qwertz',
  textOptions: {
    punctuation: true,
    numbers: true,
    lowercase: false,
    splitSections: true,
    sectionLength: 400,
  },
  lastPractice: null,
};

/** Inhalt eines JSON-Backups. */
export interface BackupData {
  app: 'tipptrainer';
  version: number;
  exportedAt: string;
  settings: Settings;
  sessions: SessionRecord[];
  texts: CustomText[];
}
