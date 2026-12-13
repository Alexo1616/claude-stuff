import { useCallback, useEffect, useState } from 'react';
import { buildPractice, type PracticeRequest, type PreparedPractice } from '../core/practice';
import { practiceContextFrom } from '../core/practiceContext';
import { buildSessionRecord, sortByDate } from '../core/stats';
import { getLayout } from '../core/layouts';
import { createId } from '../core/format';
import type { EngineState } from '../core/typingEngine';
import type { SessionRecord } from '../core/types';
import { useAppData } from '../state/useAppData';
import { useUi } from '../state/UiContext';
import { SetupPanel } from '../components/practice/SetupPanel';
import { TypingSession } from '../components/practice/TypingSession';
import { ResultView } from '../components/practice/ResultView';
import { t } from '../i18n';

type Phase =
  | { type: 'setup' }
  | { type: 'typing'; practice: PreparedPractice; run: number }
  | {
      type: 'result';
      practice: PreparedPractice;
      record: SessionRecord;
      previous: SessionRecord | null;
    };

export function PracticeView() {
  const { data, addSession, updateSettings, pendingPractice, requestPractice } = useAppData();
  const { setFocusMode, navigate } = useUi();
  const [phase, setPhase] = useState<Phase>({ type: 'setup' });
  const [error, setError] = useState<string | null>(null);
  const layout = getLayout(data.settings.layoutId);

  useEffect(() => {
    setFocusMode(phase.type === 'typing');
    return () => setFocusMode(false);
  }, [phase.type, setFocusMode]);

  const start = useCallback((practice: PreparedPractice) => {
    setError(null);
    setPhase({ type: 'typing', practice, run: Date.now() });
  }, []);

  const startRequest = useCallback(
    (req: PracticeRequest) => {
      const result = buildPractice(
        req,
        practiceContextFrom(data.settings, data.texts, data.sessions),
      );
      if (result.ok) {
        updateSettings({ lastPractice: result.practice.request });
        start(result.practice);
      } else {
        setError(t.setup.errors[result.error]);
        setPhase({ type: 'setup' });
      }
    },
    [data.settings, data.texts, data.sessions, start, updateSettings],
  );

  // Übung aus anderer Ansicht angefordert (z. B. „Üben" bei eigenem Text)
  useEffect(() => {
    if (pendingPractice) {
      requestPractice(null);
      startRequest(pendingPractice);
    }
  }, [pendingPractice, requestPractice, startRequest]);

  const finish = useCallback(
    (state: EngineState, now: number) => {
      if (phase.type !== 'typing') return;
      const { practice } = phase;
      const record = buildSessionRecord(
        state,
        {
          id: createId(),
          date: new Date(),
          source: practice.request.kind,
          textId: practice.textId,
          title: practice.title,
          layoutId: layout.id,
        },
        now,
      );
      const previous = sortByDate(data.sessions).at(-1) ?? null;
      addSession(record);
      setPhase({ type: 'result', practice, record, previous });
    },
    [phase, layout.id, data.sessions, addSession],
  );

  const abort = useCallback(() => setPhase({ type: 'setup' }), []);

  if (phase.type === 'typing') {
    return (
      <TypingSession
        key={phase.run}
        practice={phase.practice}
        settings={data.settings}
        layout={layout}
        onFinish={finish}
        onAbort={abort}
      />
    );
  }

  if (phase.type === 'result') {
    const { practice } = phase;
    const idx = practice.request.sectionIndex;
    const hasNext =
      practice.request.length.type === 'section' && idx + 1 < practice.sections.length;
    return (
      <ResultView
        record={phase.record}
        previous={phase.previous}
        layout={layout}
        hasNextSection={hasNext}
        onAgain={() => start(practice)}
        onNextSection={() => startRequest({ ...practice.request, sectionIndex: idx + 1 })}
        onNew={() => setPhase({ type: 'setup' })}
        onWeakness={() =>
          startRequest({
            kind: 'weakness',
            textId: null,
            length: { type: 'words', count: 50 },
            sectionIndex: 0,
          })
        }
        onStats={() => navigate('stats')}
      />
    );
  }

  return (
    <>
      {error && (
        <p className="error-msg" role="alert">
          {error}
        </p>
      )}
      <SetupPanel onStart={start} />
    </>
  );
}
