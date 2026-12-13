import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from './storageAdapter';
import { BackupError, Repository, createBackup, mergeData, parseBackup } from './repository';
import { DEFAULT_SETTINGS, type SessionRecord } from '../core/types';

const session = (id: string, date: string): SessionRecord => ({
  id,
  date,
  durationMs: 1000,
  source: 'random',
  textId: null,
  title: 'x',
  layoutId: 'de-qwertz',
  errorMode: 'correct',
  finishReason: 'completed',
  chars: 10,
  keystrokes: 10,
  errors: 0,
  cpm: 600,
  wpm: 120,
  accuracy: 100,
  keyStats: {},
  errorWords: [],
});

describe('Repository', () => {
  it('liefert Standardwerte bei leerem Speicher', async () => {
    const repo = new Repository(new MemoryStorageAdapter());
    expect(await repo.load()).toEqual({ settings: DEFAULT_SETTINGS, sessions: [], texts: [] });
  });

  it('speichert und lädt Daten', async () => {
    const adapter = new MemoryStorageAdapter();
    const repo = new Repository(adapter);
    await repo.saveAll({
      settings: { ...DEFAULT_SETTINGS, fontSize: 40 },
      sessions: [session('a', '2026-12-01T00:00:00Z')],
      texts: [{ id: 't', title: 'T', content: 'abc', createdAt: '', updatedAt: '' }],
    });
    const loaded = await new Repository(adapter).load();
    expect(loaded.settings.fontSize).toBe(40);
    expect(loaded.sessions).toHaveLength(1);
    expect(loaded.texts[0]?.content).toBe('abc');
    await repo.reset();
    expect((await repo.load()).sessions).toEqual([]);
  });

  it('übersteht kaputte Daten', async () => {
    const adapter = new MemoryStorageAdapter();
    await adapter.set('v1.sessions', '{kaputt');
    await adapter.set('v1.settings', '{"fontSize": 30, "textOptions": {"lowercase": true}}');
    const loaded = await new Repository(adapter).load();
    expect(loaded.sessions).toEqual([]);
    expect(loaded.settings.fontSize).toBe(30);
    expect(loaded.settings.textOptions.lowercase).toBe(true);
    expect(loaded.settings.textOptions.punctuation).toBe(true);
  });
});

describe('Backup', () => {
  const data = {
    settings: DEFAULT_SETTINGS,
    sessions: [session('a', '2026-12-01T00:00:00Z')],
    texts: [],
  };

  it('Export und Import ergeben denselben Datenstand', () => {
    const json = JSON.stringify(createBackup(data));
    expect(parseBackup(json)).toEqual(data);
  });

  it('lehnt ungültige Dateien ab', () => {
    expect(() => parseBackup('nope')).toThrow(BackupError);
    expect(() => parseBackup('{"app":"andere"}')).toThrow('notABackup');
    expect(() => parseBackup('{"app":"tipptrainer","version":99}')).toThrow('unsupportedVersion');
  });

  it('verwirft ungültige Einträge', () => {
    const json = JSON.stringify({ ...createBackup(data), sessions: [{ id: 1 }, data.sessions[0]] });
    expect(parseBackup(json).sessions).toHaveLength(1);
  });

  it('Zusammenführen nach ID', () => {
    const merged = mergeData(data, {
      ...data,
      sessions: [session('a', '2026-12-01T00:00:00Z'), session('b', '2026-11-01T00:00:00Z')],
    });
    expect(merged.sessions.map((s) => s.id)).toEqual(['b', 'a']);
  });
});
