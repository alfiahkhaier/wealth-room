import { useState } from 'react';
import type { GoldForm, GoldProduct, GoldTx } from '../lib/types';
import { actions } from '../lib/store';
import { GOLD_PRODUCTS } from '../lib/categories';
import { rp, todayISO } from '../lib/format';
import { Button, Field, Input, MoneyInput, Select, Textarea } from './ui';

type Draft = { product: GoldProduct; form: GoldForm; brand: string; date: string; weight: string; karat: string; pricePerGram: number | ''; notes: string };

export function GoldTxForm({ initial, onDone, onCancel }: { initial?: GoldTx; onDone: (id: string) => void; onCancel?: () => void }) {
  const [d, setD] = useState<Draft>(() => initial
    ? { product: initial.product, form: initial.form, brand: initial.brand, date: initial.date, weight: String(initial.weightGram), karat: String(initial.karat), pricePerGram: initial.pricePerGram, notes: initial.notes }
    : { product: 'antam', form: 'batangan', brand: 'Antam', date: todayISO(), weight: '', karat: '24', pricePerGram: '', notes: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const weight = Number(d.weight.replace(',', '.'));
  const total = weight > 0 && d.pricePerGram ? weight * d.pricePerGram : 0;

  function submit() {
    const e: Record<string, string> = {};
    if (!(weight > 0)) e.weight = 'Berat harus lebih dari 0 gram';
    if (!d.pricePerGram || d.pricePerGram <= 0) e.price = 'Harga beli per gram wajib diisi';
    if (!d.date || d.date > todayISO()) e.date = 'Tanggal tidak boleh di masa depan';
    const k = Number(d.karat);
    if (!(k > 0 && k <= 24)) e.karat = 'Kadar antara 1–24 karat';
    setErr(e);
    if (Object.keys(e).length) return;
    const payload = { product: d.product, form: d.form, brand: d.brand.trim(), date: d.date, weightGram: weight, karat: k, pricePerGram: d.pricePerGram as number, notes: d.notes.trim() };
    if (initial) { actions.updateGoldTx(initial.id, payload); onDone(initial.id); }
    else onDone(actions.addGoldTx(payload));
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Produk / sumber harga" required>{(id) => <Select id={id} value={d.product} onChange={(e) => set('product', e.target.value as GoldProduct)}>{GOLD_PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field>
        <Field label="Jenis emas" required>{(id) => <Select id={id} value={d.form} onChange={(e) => set('form', e.target.value as GoldForm)}><option value="batangan">Batangan</option><option value="koin">Koin</option><option value="perhiasan">Perhiasan</option></Select>}</Field>
        <Field label="Merek">{(id) => <Input id={id} value={d.brand} onChange={(e) => set('brand', e.target.value)} placeholder="Antam, UBS…" />}</Field>
        <Field label="Tanggal pembelian" required error={err.date}>{(id) => <Input id={id} type="date" max={todayISO()} value={d.date} onChange={(e) => set('date', e.target.value)} />}</Field>
        <Field label="Berat (gram)" required error={err.weight}>{(id) => <Input id={id} inputMode="decimal" value={d.weight} onChange={(e) => set('weight', e.target.value)} placeholder="10" />}</Field>
        <Field label="Kadar (karat)" required error={err.karat} hint="24 = emas murni">{(id) => <Input id={id} inputMode="decimal" value={d.karat} onChange={(e) => set('karat', e.target.value)} />}</Field>
      </div>
      <Field label="Harga beli per gram" required error={err.price}>{(id) => <MoneyInput id={id} value={d.pricePerGram} onChange={(v) => set('pricePerGram', v)} />}</Field>
      <div className="flex items-center justify-between rounded-xl bg-cream px-4 py-3 text-sm"><span className="text-muted">Total modal</span><span className="num font-bold text-forest">{rp(total)}</span></div>
      <Field label="Catatan">{(id) => <Textarea id={id} value={d.notes} onChange={(e) => set('notes', e.target.value)} />}</Field>
      <div className="flex justify-end gap-2 pt-1">
        {onCancel && <Button variant="outline" onClick={onCancel}>Batal</Button>}
        <Button variant="gold" onClick={submit}>{initial ? 'Simpan perubahan' : 'Simpan emas'}</Button>
      </div>
    </div>
  );
}
