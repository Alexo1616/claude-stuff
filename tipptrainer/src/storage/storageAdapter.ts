/**
 * Minimale, asynchrone Schlüssel-Wert-Schnittstelle. Asynchron, damit später
 * IndexedDB oder ein anderer Speicher ohne Änderungen am Rest der App
 * eingesetzt werden kann.
 */
export interface StorageAdapter {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export class LocalStorageAdapter implements StorageAdapter {
  constructor(private readonly prefix = 'tipptrainer.') {}

  async get(key: string): Promise<string | null> {
    return window.localStorage.getItem(this.prefix + key);
  }

  async set(key: string, value: string): Promise<void> {
    window.localStorage.setItem(this.prefix + key, value);
  }

  async remove(key: string): Promise<void> {
    window.localStorage.removeItem(this.prefix + key);
  }
}

/** Flüchtiger Speicher für Tests oder wenn localStorage nicht verfügbar ist. */
export class MemoryStorageAdapter implements StorageAdapter {
  private readonly data = new Map<string, string>();

  async get(key: string): Promise<string | null> {
    return this.data.get(key) ?? null;
  }

  async set(key: string, value: string): Promise<void> {
    this.data.set(key, value);
  }

  async remove(key: string): Promise<void> {
    this.data.delete(key);
  }
}

export function createDefaultAdapter(): StorageAdapter {
  try {
    const probe = '__tipptrainer_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return new LocalStorageAdapter();
  } catch {
    return new MemoryStorageAdapter();
  }
}
