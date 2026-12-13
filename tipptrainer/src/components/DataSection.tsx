import { useRef, useState } from 'react';
import { BackupError, createBackup, parseBackup, type AppData } from '../storage/repository';
import { useAppData } from '../state/useAppData';
import { ConfirmDialog } from './ConfirmDialog';
import { t } from '../i18n';

/** Export, Import und Zurücksetzen aller Daten. */
export function DataSection() {
  const { data, importData, resetAll } = useAppData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<AppData | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  const exportBackup = () => {
    const json = JSON.stringify(createBackup(data), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tipptrainer-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const readFile = async (file: File) => {
    try {
      setPending(parseBackup(await file.text()));
      setMessage(null);
    } catch (e) {
      const key =
        e instanceof BackupError ? (e.message as keyof typeof t.data.importErrors) : 'unknown';
      setMessage({ text: t.data.importErrors[key] ?? t.data.importErrors.unknown, error: true });
    }
  };

  const doImport = (mode: 'merge' | 'replace') => {
    if (pending) importData(pending, mode);
    setPending(null);
    setMessage({ text: t.data.importDone });
  };

  return (
    <div className="card">
      <h2>{t.data.title}</h2>
      <p className="muted">{t.data.intro}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" className="btn" onClick={exportBackup}>
          {t.data.export}
        </button>
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
          {t.data.import}
        </button>
        <button type="button" className="btn btn-danger" onClick={() => setResetOpen(true)}>
          {t.data.reset}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void readFile(f);
            e.target.value = '';
          }}
        />
      </div>
      <p
        role="status"
        className={message?.error ? 'error-msg' : 'status-msg'}
        style={{ marginTop: 12 }}
      >
        {message?.text}
      </p>

      <ConfirmDialog
        open={pending !== null}
        title={t.data.importTitle}
        cancelLabel={t.data.cancel}
        onCancel={() => setPending(null)}
        actions={[
          { label: t.data.importMerge, variant: 'primary', onClick: () => doImport('merge') },
          { label: t.data.importReplace, variant: 'danger', onClick: () => doImport('replace') },
        ]}
      >
        <p>{pending ? t.data.importSummary(pending.sessions.length, pending.texts.length) : ''}</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={resetOpen}
        title={t.data.resetTitle}
        cancelLabel={t.data.cancel}
        onCancel={() => {
          setResetOpen(false);
          setConfirmText('');
        }}
        actions={[
          {
            label: t.data.resetConfirm,
            variant: 'danger',
            disabled: confirmText.trim() !== t.data.resetConfirmWord,
            onClick: () => {
              void resetAll().then(() => {
                setResetOpen(false);
                setConfirmText('');
                setMessage({ text: t.data.resetDone });
              });
            },
          },
        ]}
      >
        <p>{t.data.resetText}</p>
        <div className="field">
          <label htmlFor="reset-confirm">{t.data.resetConfirmLabel}</label>
          <input
            id="reset-confirm"
            className="input"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            autoComplete="off"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
