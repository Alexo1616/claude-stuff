import { de, type Messages } from './de';

const catalogs: Record<string, Messages> = { de };

/** Aktuell nur Deutsch. Später: Sprache aus den Einstellungen wählen. */
export const t: Messages = catalogs.de ?? de;

export type { Messages };
