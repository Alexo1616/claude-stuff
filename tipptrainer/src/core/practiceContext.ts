import type { PracticeContext } from './practice';
import type { CustomText, SessionRecord, Settings } from './types';
import { getLayout } from './layouts';
import { weakChars } from './stats';
import { LIBRARY } from '../data/library';
import { GERMAN_WORDS } from '../data/words';
import { t } from '../i18n';

/** Stellt den Kontext für `buildPractice` aus den App-Daten zusammen. */
export function practiceContextFrom(
  settings: Settings,
  texts: CustomText[],
  sessions: SessionRecord[],
): PracticeContext {
  const layout = getLayout(settings.layoutId);
  return {
    library: LIBRARY,
    customTexts: texts,
    words: GERMAN_WORDS,
    weakChars: weakChars(sessions.slice(-30), layout),
    textOptions: settings.textOptions,
    layout,
    labels: { random: t.setup.sources.random, weakness: t.setup.sources.weakness },
  };
}
