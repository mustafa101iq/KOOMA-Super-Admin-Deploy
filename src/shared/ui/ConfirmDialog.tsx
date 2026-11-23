import {AlertTriangle, X} from 'lucide-react';

/** In-app confirmation (replaces window.confirm): RTL, themed, keyboard-closable via the close button. */
export function ConfirmDialog({title, message, confirmLabel, danger = false, busy = false, onConfirm, onCancel}: {
  title: string; message: string; confirmLabel: string; danger?: boolean; busy?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return <div className="modal-backdrop" dir="rtl" onMouseDown={e => { if (e.target === e.currentTarget && !busy) onCancel(); }}>
    <section className="modal compact-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title" aria-describedby="confirm-dialog-body">
      <div className="modal-header"><div><h2 id="confirm-dialog-title">{title}</h2></div><button type="button" className="icon-btn" aria-label="إغلاق" disabled={busy} onClick={onCancel}><X size={18}/></button></div>
      <div className="modal-body"><p id="confirm-dialog-body" className="demo-warning"><AlertTriangle size={16} aria-hidden="true"/> {message}</p></div>
      <div className="modal-footer"><button type="button" className="btn light" disabled={busy} onClick={onCancel}>إلغاء</button>
        <button type="button" className={`btn ${danger ? 'kooma-danger-button' : 'blue'}`} disabled={busy} onClick={onConfirm} autoFocus>{confirmLabel}</button></div>
    </section>
  </div>;
}
