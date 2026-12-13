import { useMemo, useRef, useState } from 'react';
import type { CustomText } from '../core/types';
import { createId, formatDate } from '../core/format';
import { normalizeTypography, removeUntypeable } from '../core/textProcessing';
import { getLayout } from '../core/layouts';
import { LIBRARY } from '../data/library';
import { useAppData } from '../state/useAppData';
import { useUi } from '../state/UiContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { t } from '../i18n';
import styles from './TextsView.module.css';

interface Draft {
  id: string | null;
  title: string;
  content: string;
}

const MAX_FILE_BYTES = 2 * 1024 * 1024;

export function TextsView() {
  const { data, saveText, deleteText, requestPractice } = useAppData();
  const { navigate } = useUi();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toDelete, setToDelete] = useState<CustomText | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [validation, setValidation] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const layout = getLayout(data.settings.layoutId);

  const untypeable = useMemo(() => {
    if (!draft?.content) return [];
    return removeUntypeable(normalizeTypography(draft.content), layout).removed;
  }, [draft?.content, layout]);

  const startPractice = (id: string, kind: 'custom' | 'library') => {
    requestPractice({ kind, textId: id, length: { type: 'section' }, sectionIndex: 0 });
    navigate('practice');
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!draft.content.trim()) {
      setValidation(t.texts.validationEmpty);
      return;
    }
    const now = new Date().toISOString();
    const existing = data.texts.find((x) => x.id === draft.id);
    saveText({
      id: draft.id ?? createId(),
      title: draft.title.trim() || t.texts.untitled,
      content: draft.content,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    setDraft(null);
    setValidation(null);
    setMessage({ text: t.texts.savedMsg });
  };

  const importFile = async (file: File) => {
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error('too large');
      const content = await file.text();
      const title = file.name.replace(/\.txt$/i, '');
      setDraft({ id: null, title, content });
      setMessage({ text: t.texts.imported(title) });
    } catch {
      setMessage({ text: t.texts.importError, error: true });
    }
  };

  return (
    <section className={styles.view} aria-labelledby="texts-title">
      <h1 id="texts-title">{t.texts.title}</h1>
      <p className="muted">{t.texts.intro}</p>

      <div className={styles.toolbar}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setDraft({ id: null, title: '', content: '' });
            setValidation(null);
          }}
        >
          {t.texts.newText}
        </button>
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
          {t.texts.importFile}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".txt,text/plain"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importFile(f);
            e.target.value = '';
          }}
        />
      </div>

      <p role="status" className={message?.error ? 'error-msg' : 'status-msg'}>
        {message?.text}
      </p>

      {draft && (
        <form className={`card ${styles.editor}`} onSubmit={save} aria-label={t.texts.newText}>
          <div className="field">
            <label htmlFor="text-title">{t.texts.fieldTitle}</label>
            <input
              id="text-title"
              className="input"
              value={draft.title}
              placeholder={t.texts.placeholderTitle}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="text-content">{t.texts.fieldContent}</label>
            <textarea
              id="text-content"
              className="input"
              value={draft.content}
              placeholder={t.texts.placeholderContent}
              onChange={(e) => setDraft({ ...draft, content: e.target.value })}
              aria-invalid={validation ? true : undefined}
              aria-describedby="text-validation"
              rows={10}
            />
          </div>
          <div id="text-validation">
            {validation && <p className="error-msg">{validation}</p>}
            {untypeable.length > 0 && (
              <p className="notice">{t.texts.untypeable(untypeable.join(' '))}</p>
            )}
          </div>
          <div className={styles.editorActions}>
            <button type="submit" className="btn btn-primary">
              {t.texts.save}
            </button>
            <button type="button" className="btn" onClick={() => setDraft(null)}>
              {t.texts.cancel}
            </button>
          </div>
        </form>
      )}

      {data.texts.length === 0 ? (
        !draft && <p className="muted">{t.texts.empty}</p>
      ) : (
        <ul className={styles.list}>
          {data.texts.map((ct) => (
            <li key={ct.id} className={styles.item}>
              <div className={styles.itemText}>
                <h2 className={styles.itemTitle}>{ct.title}</h2>
                <p className="muted">{t.texts.meta(ct.content.length, formatDate(ct.updatedAt))}</p>
                <p className={styles.excerpt}>{ct.content.slice(0, 160)}</p>
              </div>
              <div className={styles.itemActions}>
                <button
                  type="button"
                  className="btn btn-primary btn-small"
                  onClick={() => startPractice(ct.id, 'custom')}
                  aria-label={`${t.texts.practice}: ${ct.title}`}
                >
                  {t.texts.practice}
                </button>
                <button
                  type="button"
                  className="btn btn-small"
                  onClick={() => setDraft({ id: ct.id, title: ct.title, content: ct.content })}
                  aria-label={`${t.texts.edit}: ${ct.title}`}
                >
                  {t.texts.edit}
                </button>
                <button
                  type="button"
                  className="btn btn-small btn-danger"
                  onClick={() => setToDelete(ct)}
                  aria-label={`${t.texts.delete}: ${ct.title}`}
                >
                  {t.texts.delete}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className={styles.libHead}>{t.texts.library}</h2>
      <ul className={styles.list}>
        {LIBRARY.map((lt) => (
          <li key={lt.id} className={styles.item}>
            <div className={styles.itemText}>
              <h3 className={styles.itemTitle}>{lt.title}</h3>
              <p className="muted">
                {lt.author}, {lt.year}
              </p>
            </div>
            <div className={styles.itemActions}>
              <button
                type="button"
                className="btn btn-small"
                onClick={() => startPractice(lt.id, 'library')}
                aria-label={`${t.texts.practice}: ${lt.title}`}
              >
                {t.texts.practice}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={toDelete !== null}
        title={t.texts.deleteConfirmTitle}
        cancelLabel={t.texts.cancel}
        onCancel={() => setToDelete(null)}
        actions={[
          {
            label: t.texts.delete,
            variant: 'danger',
            onClick: () => {
              if (toDelete) deleteText(toDelete.id);
              setToDelete(null);
              setMessage({ text: t.texts.deletedMsg });
            },
          },
        ]}
      >
        <p>{toDelete ? t.texts.deleteConfirm(toDelete.title) : ''}</p>
      </ConfirmDialog>
    </section>
  );
}
