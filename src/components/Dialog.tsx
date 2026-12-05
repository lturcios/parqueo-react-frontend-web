import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  titleId: string;
  title: string;
  subtitle?: ReactNode;
  busy?: boolean;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Modal shell: overlay, Escape and outside click close it unless busy. */
export default function Dialog({ titleId, title, subtitle, busy = false, wide = false, onClose, children }: DialogProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => !busy && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto bg-card border border-border rounded-2xl shadow-xl p-6 space-y-5`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id={titleId} className="text-lg font-bold">{title}</h3>
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Cerrar" className="p-1 rounded-lg hover:bg-accent disabled:opacity-50">
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const fieldLabel = 'text-[10px] font-black uppercase text-muted-foreground tracking-widest';
export const fieldInput = 'w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none disabled:opacity-60';
export const secondaryButton = 'px-4 py-2 rounded-xl border border-border text-sm font-bold hover:bg-accent disabled:opacity-50';
export const primaryButton = 'px-4 py-2 rounded-xl bg-primary text-white text-sm font-bold inline-flex items-center gap-2 hover:bg-primary/90 disabled:opacity-50';
