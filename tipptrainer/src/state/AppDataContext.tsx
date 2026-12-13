import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { PracticeRequest } from '../core/practice';
import { Repository, mergeData, type AppData } from '../storage/repository';
import { createDefaultAdapter } from '../storage/storageAdapter';
import { DEFAULT_SETTINGS } from '../core/types';
import { AppDataContext, type AppDataApi } from './useAppData';

export function AppDataProvider({
  children,
  repository,
}: {
  children: ReactNode;
  repository?: Repository;
}) {
  const repo = useMemo(() => repository ?? new Repository(createDefaultAdapter()), [repository]);
  const [data, setData] = useState<AppData | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [pendingPractice, requestPractice] = useState<PracticeRequest | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    let cancelled = false;
    repo
      .load()
      .then((d) => {
        if (!cancelled) {
          loaded.current = true;
          setData(d);
        }
      })
      .catch(() => {
        if (!cancelled) setData({ settings: DEFAULT_SETTINGS, sessions: [], texts: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [repo]);

  const persist = useCallback(
    (p: Promise<void>) => {
      p.then(() => setSaveError(false)).catch(() => setSaveError(true));
    },
    [setSaveError],
  );

  const update = useCallback(
    (fn: (d: AppData) => AppData, save: (d: AppData) => Promise<void>) => {
      setData((prev) => {
        if (!prev) return prev;
        const next = fn(prev);
        persist(save(next));
        return next;
      });
    },
    [persist],
  );

  const api = useMemo<AppDataApi | null>(() => {
    if (!data) return null;
    return {
      data,
      saveError,
      updateSettings: (patch) =>
        update(
          (d) => ({ ...d, settings: { ...d.settings, ...patch } }),
          (d) => repo.saveSettings(d.settings),
        ),
      addSession: (session) =>
        update(
          (d) => ({ ...d, sessions: [...d.sessions, session] }),
          (d) => repo.saveSessions(d.sessions),
        ),
      saveText: (text) =>
        update(
          (d) => {
            const exists = d.texts.some((x) => x.id === text.id);
            return {
              ...d,
              texts: exists
                ? d.texts.map((x) => (x.id === text.id ? text : x))
                : [...d.texts, text],
            };
          },
          (d) => repo.saveTexts(d.texts),
        ),
      deleteText: (id) =>
        update(
          (d) => ({ ...d, texts: d.texts.filter((x) => x.id !== id) }),
          (d) => repo.saveTexts(d.texts),
        ),
      importData: (imported, mode) =>
        update(
          (d) => (mode === 'replace' ? imported : mergeData(d, imported)),
          (d) => repo.saveAll(d),
        ),
      resetAll: async () => {
        await repo.reset();
        setData({ settings: { ...DEFAULT_SETTINGS }, sessions: [], texts: [] });
      },
      pendingPractice,
      requestPractice,
    };
  }, [data, saveError, update, repo, pendingPractice]);

  if (!api) {
    return (
      <p role="status" style={{ padding: 32 }}>
        Lade …
      </p>
    );
  }
  return <AppDataContext.Provider value={api}>{children}</AppDataContext.Provider>;
}
