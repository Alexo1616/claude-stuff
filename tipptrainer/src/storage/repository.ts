/**
 * Fachliche Speicherschicht: Einstellungen, Übungen und eigene Texte.
 * Kennt nur den `StorageAdapter`, nicht den konkreten Speicher.
 */
import {
  DEFAULT_SETTINGS,
  type BackupData,
  type CustomText,
  type SessionRecord,
  type Settings,
} from '../core/types';
import type { StorageAdapter } from './storageAdapter';

export const SCHEMA_VERSION = 1;

const KEYS = {
  settings: 'v1.settings',
  sessions: 'v1.sessions',
  texts: 'v1.texts',
} as const;

export interface AppData {
  settings: Settings;
  sessions: SessionRecord[];
  texts: CustomText[];
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Ergänzt fehlende Felder mit Standardwerten (für ältere Daten). */
export function normalizeSettings(raw: unknown): Settings {
  if (!isObject(raw)) return { ...DEFAULT_SETTINGS };
  const textOptions = isObject(raw.textOptions) ? raw.textOptions : {};
  return {
    ...DEFAULT_SETTINGS,
    ...(raw as Partial<Settings>),
    textOptions: { ...DEFAULT_SETTINGS.textOptions, ...(textOptions as object) },
  };
}

function isSession(v: unknown): v is SessionRecord {
  return (
    isObject(v) &&
    typeof v.id === 'string' &&
    typeof v.date === 'string' &&
    typeof v.wpm === 'number' &&
    typeof v.cpm === 'number' &&
    typeof v.accuracy === 'number' &&
    typeof v.durationMs === 'number' &&
    isObject(v.keyStats)
  );
}

function isCustomText(v: unknown): v is CustomText {
  return (
    isObject(v) &&
    typeof v.id === 'string' &&
    typeof v.title === 'string' &&
    typeof v.content === 'string'
  );
}

function normalizeSession(s: SessionRecord): SessionRecord {
  return { ...s, errorWords: Array.isArray(s.errorWords) ? s.errorWords : [] };
}

function parseJson(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export class Repository {
  constructor(private readonly adapter: StorageAdapter) {}

  async load(): Promise<AppData> {
    const [settings, sessions, texts] = await Promise.all([
      this.adapter.get(KEYS.settings),
      this.adapter.get(KEYS.sessions),
      this.adapter.get(KEYS.texts),
    ]);
    const s = parseJson(sessions);
    const t = parseJson(texts);
    return {
      settings: normalizeSettings(parseJson(settings)),
      sessions: Array.isArray(s) ? s.filter(isSession).map(normalizeSession) : [],
      texts: Array.isArray(t) ? t.filter(isCustomText) : [],
    };
  }

  saveSettings(settings: Settings): Promise<void> {
    return this.adapter.set(KEYS.settings, JSON.stringify(settings));
  }

  saveSessions(sessions: SessionRecord[]): Promise<void> {
    return this.adapter.set(KEYS.sessions, JSON.stringify(sessions));
  }

  saveTexts(texts: CustomText[]): Promise<void> {
    return this.adapter.set(KEYS.texts, JSON.stringify(texts));
  }

  async saveAll(data: AppData): Promise<void> {
    await Promise.all([
      this.saveSettings(data.settings),
      this.saveSessions(data.sessions),
      this.saveTexts(data.texts),
    ]);
  }

  async reset(): Promise<void> {
    await Promise.all(Object.values(KEYS).map((k) => this.adapter.remove(k)));
  }
}

export function createBackup(data: AppData, now = new Date()): BackupData {
  return {
    app: 'tipptrainer',
    version: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    settings: data.settings,
    sessions: data.sessions,
    texts: data.texts,
  };
}

export class BackupError extends Error {}

/** Liest und prüft ein Backup. Ungültige Einträge werden verworfen. */
export function parseBackup(json: string): AppData {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new BackupError('invalidJson');
  }
  if (!isObject(raw) || raw.app !== 'tipptrainer') throw new BackupError('notABackup');
  if (typeof raw.version !== 'number' || raw.version > SCHEMA_VERSION) {
    throw new BackupError('unsupportedVersion');
  }
  return {
    settings: normalizeSettings(raw.settings),
    sessions: Array.isArray(raw.sessions)
      ? raw.sessions.filter(isSession).map(normalizeSession)
      : [],
    texts: Array.isArray(raw.texts) ? raw.texts.filter(isCustomText) : [],
  };
}

/** Führt zwei Datenstände zusammen (Einträge mit gleicher ID: importierter gewinnt). */
export function mergeData(current: AppData, imported: AppData): AppData {
  const byId = <T extends { id: string }>(a: T[], b: T[]) => {
    const map = new Map(a.map((x) => [x.id, x]));
    for (const x of b) map.set(x.id, x);
    return Array.from(map.values());
  };
  return {
    settings: current.settings,
    sessions: byId(current.sessions, imported.sessions).sort((x, y) =>
      x.date.localeCompare(y.date),
    ),
    texts: byId(current.texts, imported.texts),
  };
}
