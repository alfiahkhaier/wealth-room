import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';

const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
export const rp = (n: number) => idr.format(Math.round(n)).replace(/\s/g, '');
export const rpSigned = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + rp(Math.abs(n));
export function rpShort(n: number) {
  const a = Math.abs(n), sign = n < 0 ? '−' : '';
  if (a >= 1e9) return `${sign}Rp${(a / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;
  if (a >= 1e6) return `${sign}Rp${(a / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  return sign + rp(a);
}
export const pct = (n: number, d = 1) => `${n > 0 ? '+' : ''}${n.toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: d })}%`;
export const gram = (n: number) => `${n.toLocaleString('id-ID', { maximumFractionDigits: 3 })} gr`;
export function dateFmt(iso: string, pattern = 'dd MMM yyyy') {
  try { return format(parseISO(iso), pattern, { locale: idLocale }); } catch { return iso; }
}
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
export const tone = (n: number) => (n > 0 ? 'text-pos' : n < 0 ? 'text-neg' : 'text-muted');
