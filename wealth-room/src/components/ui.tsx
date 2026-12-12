import { useEffect, useId, useRef, useSyncExternalStore, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { AlertTriangle, Check, Info, X } from 'lucide-react';
import { Illustration } from './Illustration';
import { SuccessMark } from './Motion';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

// ---------- Button ----------
type BtnVariant = 'primary' | 'gold' | 'ghost' | 'outline' | 'danger';
export function Button({ variant = 'primary', size = 'md', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' }) {
  const v: Record<BtnVariant, string> = {
    primary: 'bg-forest text-cream hover:bg-forest-2',
    gold: 'bg-gold text-forest hover:brightness-105',
    ghost: 'text-ink hover:bg-black/5',
    outline: 'border border-line bg-white text-ink hover:border-forest/30',
    danger: 'bg-neg text-white hover:brightness-95',
  };
  return <button {...p} className={cx('inline-flex items-center justify-center gap-2 rounded-xl font-medium transition disabled:opacity-50 disabled:cursor-not-allowed', size === 'sm' ? 'h-9 px-3 text-sm' : 'h-11 px-4 text-[15px]', v[variant], className)} />;
}

// ---------- Surfaces ----------
export function Panel({ className, children, pad = true }: { className?: string; children: ReactNode; pad?: boolean }) {
  return <section className={cx('rounded-xl2 bg-white shadow-soft', pad && 'p-5 md:p-6', className)}>{children}</section>;
}
export function SectionTitle({ title, action, sub }: { title: string; action?: ReactNode; sub?: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="font-head text-[17px] font-bold text-forest">{title}</h2>{sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}</div>
      {action}
    </div>
  );
}
export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="font-head text-2xl font-bold text-forest md:text-[28px]">{title}</h1>{sub && <p className="mt-1 text-[15px] text-muted">{sub}</p>}</div>
      {action}
    </header>
  );
}
export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'pos' | 'neg' | 'warn' | 'gold'; children: ReactNode }) {
  const t = { neutral: 'bg-cream text-ink', pos: 'bg-pos/10 text-pos', neg: 'bg-neg/10 text-neg', warn: 'bg-warn/15 text-[#9A6A14]', gold: 'bg-gold-light/60 text-forest' }[tone];
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', t)}>{children}</span>;
}
export function Progress({ value, tone = 'forest' }: { value: number; tone?: 'forest' | 'gold' | 'pos' }) {
  const c = { forest: 'bg-forest', gold: 'bg-gold', pos: 'bg-pos' }[tone];
  return <div className="h-2 w-full overflow-hidden rounded-full bg-cream" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><div className={cx('h-full rounded-full transition-[width] duration-700', c)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl bg-cream p-1">
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className={cx('rounded-lg px-3 py-1.5 text-xs font-medium transition', value === o.id ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-ink')}>{o.label}</button>
      ))}
    </div>
  );
}
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-pos' : 'bg-[#D6D9D3]')}>
      <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
    </button>
  );
}

// ---------- Form ----------
export function Field({ label, hint, error, children, required }: { label: string; hint?: string; error?: string; children: (id: string) => ReactNode; required?: boolean }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink">{label}{required && <span className="text-neg"> *</span>}</label>
      {children(id)}
      {error ? <p className="text-xs text-neg" role="alert">{error}</p> : hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
const inputCls = 'h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-forest/40 focus:outline-none focus:ring-2 focus:ring-gold/40';
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputCls, 'pr-8', p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={3} {...p} className={cx(inputCls, 'h-auto py-2.5', p.className)} />;

/** Input angka Rupiah dengan pemisah ribuan. */
export function MoneyInput({ value, onChange, id, placeholder }: { value: number | ''; onChange: (v: number | '') => void; id?: string; placeholder?: string }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted">Rp</span>
      <Input id={id} inputMode="numeric" placeholder={placeholder ?? '0'} className="pl-10"
        value={value === '' ? '' : value.toLocaleString('id-ID')}
        onChange={(e) => { const d = e.target.value.replace(/\D/g, ''); onChange(d === '' ? '' : Number(d)); }} />
    </div>
  );
}

// ---------- Overlay (modal desktop / bottom sheet mobile) ----------
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-forest/40 wr-fade" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className="wr-sheet relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] outline-none md:max-w-lg md:rounded-3xl md:p-7">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line md:hidden" />
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-head text-lg font-bold text-forest">{title}</h2>
          <button onClick={onClose} aria-label="Tutup" className="rounded-lg p-1.5 text-muted hover:bg-cream"><X size={18} /></button>
        </div>
        {children}
        {footer && <div className="mt-6 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}
export function ConfirmDialog({ open, title, message, confirmLabel = 'Hapus', onConfirm, onClose }: { open: boolean; title: string; message: string; confirmLabel?: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={title} footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="danger" onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button></>}>
      <p className="text-[15px] text-ink">{message}</p>
    </Sheet>
  );
}

// ---------- States ----------
export function EmptyState({ illustration = 'other', title, text, action }: { illustration?: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <Illustration kind={illustration} size={96} className="wr-float" />
      <h3 className="mt-3 font-head text-base font-bold text-forest">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
export function LoadingState({ rows = 3, label = 'Memuat data' }: { rows?: number; label?: string }) {
  return (
    <div className="space-y-3" role="status" aria-label={label}>
      {Array.from({ length: rows }).map((_, i) => <div key={i} className="wr-skeleton h-12 rounded-xl" />)}
      <span className="sr-only">{label}…</span>
    </div>
  );
}
export function ErrorState({ title = 'Data tidak dapat dimuat', text, onRetry }: { title?: string; text: string; onRetry?: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-neg/20 bg-neg/5 p-4" role="alert">
      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-neg" />
      <div className="flex-1"><p className="text-sm font-medium text-neg">{title}</p><p className="mt-0.5 text-sm text-ink">{text}</p></div>
      {onRetry && <Button size="sm" variant="outline" onClick={onRetry}>Coba lagi</Button>}
    </div>
  );
}
export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <div className={cx('flex gap-2.5 rounded-xl p-3.5 text-sm', tone === 'warn' ? 'bg-warn/10 text-[#7A5410]' : 'bg-cream text-ink')}>
      <Info size={16} className="mt-0.5 shrink-0" /><div>{children}</div>
    </div>
  );
}

// ---------- Toast ----------
type Toast = { id: number; text: string; kind: 'success' | 'error' };
let toasts: Toast[] = [];
const tl = new Set<() => void>();
export function toast(text: string, kind: Toast['kind'] = 'success') {
  const t = { id: Date.now() + Math.random(), text, kind };
  toasts = [...toasts, t]; tl.forEach((l) => l());
  setTimeout(() => { toasts = toasts.filter((x) => x.id !== t.id); tl.forEach((l) => l()); }, 3200);
}
export function Toaster() {
  const list = useSyncExternalStore((l) => { tl.add(l); return () => { tl.delete(l); }; }, () => toasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:pr-6" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className="wr-sheet pointer-events-auto flex items-center gap-2.5 rounded-xl bg-forest px-4 py-3 text-sm text-cream shadow-lg">
          {t.kind === 'success' ? <Check size={16} className="text-gold" /> : <AlertTriangle size={16} className="text-neg" />}{t.text}
        </div>
      ))}
    </div>
  );
}

/** Layar sukses singkat setelah menyimpan (animasi fallback SVG). */
export function SuccessPanel({ title, text, actions }: { title: string; text: string; actions: ReactNode }) {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <SuccessMark size={84} />
      <h2 className="mt-4 font-head text-xl font-bold text-forest">{title}</h2>
      <p className="mt-1 text-sm text-muted">{text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">{actions}</div>
    </div>
  );
}
