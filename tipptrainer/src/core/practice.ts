/**
 * Baut aus einer Übungsanfrage den konkreten Übungstext.
 *
 * Erweiterungspunkt: Ein späteres Lektionssystem ergänzt `SourceKind` um
 * `lesson` und liefert hier seine Texte. Die Übungsansicht selbst kennt nur
 * das Ergebnis `PreparedPractice`.
 */
import type { LayoutDef } from './keyboardLayout';
import { prepareText } from './textProcessing';
import { randomWords, weaknessText, type Rng } from './textGenerator';
import type { CustomText, LibraryText, SourceKind, TextOptions } from './types';

export type PracticeLength =
  { type: 'section' } | { type: 'time'; minutes: number } | { type: 'words'; count: number };

export interface PracticeRequest {
  kind: SourceKind;
  textId: string | null;
  length: PracticeLength;
  sectionIndex: number;
}

export interface PreparedPractice {
  request: PracticeRequest;
  title: string;
  textId: string | null;
  /** Alle Abschnitte; geübt wird `sections[request.sectionIndex]`. */
  sections: string[];
  text: string;
  timeLimitMs: number | null;
  /** Bei „Schwächen üben": die geübten Zeichen. */
  focusChars: string[];
}

export interface PracticeContext {
  library: readonly LibraryText[];
  customTexts: readonly CustomText[];
  words: readonly string[];
  weakChars: readonly string[];
  textOptions: TextOptions;
  layout: LayoutDef;
  rng?: Rng;
  labels: { random: string; weakness: string };
}

export type BuildResult =
  { ok: true; practice: PreparedPractice } | { ok: false; error: 'textNotFound' | 'emptyText' };

/** Wortanzahl, die für ein Zeitlimit sicher reicht (bis ca. 150 WPM). */
const WORDS_PER_MINUTE_BUFFER = 150;

export function buildPractice(request: PracticeRequest, ctx: PracticeContext): BuildResult {
  const timeLimitMs = request.length.type === 'time' ? request.length.minutes * 60000 : null;

  if (request.kind === 'random' || request.kind === 'weakness') {
    const count =
      request.length.type === 'words'
        ? request.length.count
        : request.length.type === 'time'
          ? request.length.minutes * WORDS_PER_MINUTE_BUFFER
          : 50;
    const raw =
      request.kind === 'random'
        ? randomWords(ctx.words, count, ctx.rng)
        : weaknessText(ctx.words, ctx.weakChars, count, ctx.rng);
    // Wortgeneratoren: nur Satzzeichen-/Kleinschreibungsoptionen anwenden, nicht teilen
    const [text] = prepareText(raw, { ...ctx.textOptions, splitSections: false }, ctx.layout);
    if (!text) return { ok: false, error: 'emptyText' };
    return {
      ok: true,
      practice: {
        request: { ...request, sectionIndex: 0 },
        title: request.kind === 'random' ? ctx.labels.random : ctx.labels.weakness,
        textId: null,
        sections: [text],
        text,
        timeLimitMs,
        focusChars: request.kind === 'weakness' ? [...ctx.weakChars] : [],
      },
    };
  }

  const source =
    request.kind === 'library'
      ? ctx.library.find((t) => t.id === request.textId)
      : ctx.customTexts.find((t) => t.id === request.textId);
  if (!source) return { ok: false, error: 'textNotFound' };

  // Mit Zeitlimit wird der ganze Text am Stück geübt
  const options =
    request.length.type === 'time' ? { ...ctx.textOptions, splitSections: false } : ctx.textOptions;
  const sections = prepareText(source.content, options, ctx.layout);
  if (sections.length === 0) return { ok: false, error: 'emptyText' };
  const sectionIndex = Math.min(Math.max(0, request.sectionIndex), sections.length - 1);
  let text = sections[sectionIndex] ?? '';
  if (request.length.type === 'words') {
    text = text.split(' ').slice(0, request.length.count).join(' ');
  }
  return {
    ok: true,
    practice: {
      request: { ...request, sectionIndex },
      title: source.title,
      textId: source.id,
      sections,
      text,
      timeLimitMs,
      focusChars: [],
    },
  };
}
