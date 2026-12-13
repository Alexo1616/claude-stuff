import { useEffect, useRef, type ReactNode } from 'react';
import styles from './ConfirmDialog.module.css';

interface Action {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'danger' | 'default';
  disabled?: boolean;
}

interface Props {
  open: boolean;
  title: string;
  children?: ReactNode;
  actions: Action[];
  cancelLabel: string;
  onCancel: () => void;
}

/** Modaler Dialog auf Basis von <dialog> (Fokusfalle und Esc kommen vom Browser). */
export function ConfirmDialog({ open, title, children, actions, cancelLabel, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      <h2 id="dialog-title">{title}</h2>
      <div className={styles.body}>{children}</div>
      <div className={styles.actions}>
        <button type="button" className="btn" onClick={onCancel} autoFocus>
          {cancelLabel}
        </button>
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            className={`btn ${a.variant === 'danger' ? 'btn-danger' : a.variant === 'primary' ? 'btn-primary' : ''}`}
            onClick={a.onClick}
            disabled={a.disabled}
          >
            {a.label}
          </button>
        ))}
      </div>
    </dialog>
  );
}
