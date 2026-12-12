import { useMemo, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import type { Asset, DepMethod, IllustrationKey, ValuationMode } from '../lib/types';
import { actions, useStore } from '../lib/store';
import { CATEGORY_DEFAULTS, assetIllustration } from '../lib/categories';
import { valueAsset } from '../lib/valuation';
import { pct, rp, todayISO } from '../lib/format';
import { Button, Field, Input, MoneyInput, Notice, Segmented, Select, Sheet, Textarea } from './ui';
import { Illustration } from './Illustration';

type Draft = {
  name: string; categoryId: string; subType: string; brand: string; purchaseDate: string; purchasePrice: number | ''; quantity: string;
  valuationMode: ValuationMode; method: DepMethod; ratePct: string; usefulLifeYears: string; salvageValue: number | '';
  marketValue: number | ''; marketNote: string; notes: string; image?: string;
};

async function resizeImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Gambar tidak dapat dibaca')); i.src = url; });
    const scale = Math.min(1, 480 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.78);
  } finally { URL.revokeObjectURL(url); }
}

export function AssetForm({ initial, onDone, onCancel }: { initial?: Asset; onDone: (id: string) => void; onCancel?: () => void }) {
  const categories = useStore((s) => s.categories);
  const [d, setD] = useState<Draft>(() => initial ? {
    name: initial.name, categoryId: initial.categoryId, subType: initial.subType, brand: initial.brand, purchaseDate: initial.purchaseDate,
    purchasePrice: initial.purchasePrice, quantity: String(initial.quantity), valuationMode: initial.valuationMode, method: initial.method,
    ratePct: String(initial.ratePct), usefulLifeYears: initial.usefulLifeYears ? String(initial.usefulLifeYears) : '', salvageValue: initial.salvageValue || '',
    marketValue: initial.marketHistory[initial.marketHistory.length - 1]?.value ?? '', marketNote: '', notes: initial.notes, image: initial.image,
  } : {
    name: '', categoryId: 'electronics', subType: 'Laptop', brand: '', purchaseDate: todayISO(), purchasePrice: '', quantity: '1',
    valuationMode: 'depreciation', method: 'declining', ratePct: '25', usefulLifeYears: '', salvageValue: '', marketValue: '', marketNote: '', notes: '',
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const [newCat, setNewCat] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const cat = categories.find((c) => c.id === d.categoryId);

  function changeCategory(id: string) {
    const c = categories.find((x) => x.id === id);
    const def = CATEGORY_DEFAULTS[id];
    setD((p) => ({ ...p, categoryId: id, subType: c?.subTypes[0] ?? 'Lainnya', ...(def && !initial ? { valuationMode: def.mode, method: def.method, ratePct: String(def.rate) } : {}) }));
  }

  const toAsset = (): Omit<Asset, 'id' | 'createdAt' | 'updatedAt'> => {
    const prevHistory = initial?.marketHistory ?? [];
    const last = prevHistory[prevHistory.length - 1];
    const mv = d.marketValue === '' ? null : d.marketValue;
    const marketHistory = d.valuationMode === 'market' && mv !== null && (!last || last.value !== mv)
      ? [...prevHistory, { value: mv, date: todayISO(), note: d.marketNote.trim() }] : prevHistory;
    return {
      name: d.name.trim(), categoryId: d.categoryId, subType: d.subType, brand: d.brand.trim(), purchaseDate: d.purchaseDate,
      purchasePrice: Number(d.purchasePrice) || 0, quantity: Number(d.quantity.replace(',', '.')) || 0, valuationMode: d.valuationMode, method: d.method,
      ratePct: Number(d.ratePct.replace(',', '.')) || 0, usefulLifeYears: d.usefulLifeYears ? Number(d.usefulLifeYears.replace(',', '.')) : null,
      salvageValue: Number(d.salvageValue) || 0, marketHistory, notes: d.notes.trim(), image: d.image, demo: initial?.demo,
    };
  };
  const preview = useMemo(() => {
    const a = toAsset();
    if (!a.purchasePrice || !a.quantity) return null;
    return valueAsset({ ...a, id: 'preview', createdAt: '', updatedAt: '' }, new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);

  function submit() {
    const a = toAsset(), e: Record<string, string> = {};
    if (!a.name) e.name = 'Nama aset wajib diisi';
    if (!a.purchasePrice || a.purchasePrice <= 0) e.price = 'Harga beli wajib diisi';
    if (!(a.quantity > 0)) e.qty = 'Jumlah minimal 1';
    if (!d.purchaseDate || d.purchaseDate > todayISO()) e.date = 'Tanggal tidak boleh di masa depan';
    if (a.valuationMode === 'depreciation' && (a.ratePct < 0 || a.ratePct > 100)) e.rate = 'Rate 0–100% per tahun';
    if (a.valuationMode === 'market' && d.marketValue === '') e.market = 'Isi nilai pasar per unit saat ini';
    if (a.salvageValue > a.purchasePrice) e.salvage = 'Nilai sisa tidak boleh melebihi harga beli';
    setErr(e);
    if (Object.keys(e).length) return;
    if (initial) { actions.updateAsset(initial.id, a); onDone(initial.id); } else onDone(actions.addAsset(a));
  }

  async function onImage(f?: File) {
    if (!f) return;
    try { set('image', await resizeImage(f)); } catch (e) { setErr((p) => ({ ...p, image: (e as Error).message })); }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
      <div className="flex flex-col items-center gap-3 lg:sticky lg:top-24 lg:self-start">
        <div className="relative flex h-44 w-44 items-center justify-center overflow-hidden rounded-3xl bg-cream">
          {d.image ? <img src={d.image} alt="Foto aset" className="h-full w-full object-cover" /> : <Illustration kind={assetIllustration(d.subType, cat)} size={140} bg={false} />}
          {d.image && <button onClick={() => set('image', undefined)} aria-label="Hapus foto" className="absolute right-2 top-2 rounded-full bg-white/90 p-1"><X size={14} /></button>}
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-forest">
          <ImagePlus size={16} />Unggah foto sendiri (opsional)
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => onImage(e.target.files?.[0])} />
        </label>
        {err.image && <p className="text-xs text-neg">{err.image}</p>}
      </div>

      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Nama aset" required error={err.name}>{(id) => <Input id={id} value={d.name} onChange={(e) => set('name', e.target.value)} placeholder="Contoh: MacBook Air" />}</Field></div>
          <Field label="Kategori" required>{(id) => (
            <Select id={id} value={d.categoryId} onChange={(e) => e.target.value === '__new' ? setNewCat(true) : changeCategory(e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="__new">+ Buat kategori baru…</option>
            </Select>)}</Field>
          <Field label="Jenis">{(id) => <Select id={id} value={d.subType} onChange={(e) => set('subType', e.target.value)}>{(cat?.subTypes ?? ['Lainnya']).map((s) => <option key={s}>{s}</option>)}</Select>}</Field>
          <Field label="Merek / model">{(id) => <Input id={id} value={d.brand} onChange={(e) => set('brand', e.target.value)} placeholder="Opsional" />}</Field>
          <Field label="Tanggal pembelian" required error={err.date}>{(id) => <Input id={id} type="date" max={todayISO()} value={d.purchaseDate} onChange={(e) => set('purchaseDate', e.target.value)} />}</Field>
          <Field label="Harga beli per unit" required error={err.price}>{(id) => <MoneyInput id={id} value={d.purchasePrice} onChange={(v) => set('purchasePrice', v)} />}</Field>
          <Field label="Jumlah unit" required error={err.qty}>{(id) => <Input id={id} inputMode="decimal" value={d.quantity} onChange={(e) => set('quantity', e.target.value)} />}</Field>
        </div>

        <div className="space-y-4 rounded-2xl border border-line p-4 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-head font-bold text-forest">Metode valuasi</p>
            <Segmented label="Metode valuasi" value={d.valuationMode} onChange={(v) => set('valuationMode', v)} options={[{ id: 'depreciation', label: 'Penyusutan' }, { id: 'market', label: 'Nilai pasar manual' }]} />
          </div>
          {d.valuationMode === 'depreciation' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Metode penyusutan" required>{(id) => <Select id={id} value={d.method} onChange={(e) => set('method', e.target.value as DepMethod)}><option value="straight">Garis lurus (straight-line)</option><option value="declining">Saldo menurun (declining balance)</option></Select>}</Field>
              <Field label="Rate penyusutan per tahun (%)" required error={err.rate}>{(id) => <Input id={id} inputMode="decimal" value={d.ratePct} onChange={(e) => set('ratePct', e.target.value)} />}</Field>
              <Field label="Umur ekonomis (tahun)" hint="Opsional. Setelah lewat, nilai = nilai sisa">{(id) => <Input id={id} inputMode="decimal" value={d.usefulLifeYears} onChange={(e) => set('usefulLifeYears', e.target.value)} />}</Field>
              <Field label="Nilai sisa per unit" hint="Opsional. Batas bawah nilai" error={err.salvage}>{(id) => <MoneyInput id={id} value={d.salvageValue} onChange={(v) => set('salvageValue', v)} />}</Field>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nilai pasar per unit saat ini" required error={err.market}>{(id) => <MoneyInput id={id} value={d.marketValue} onChange={(v) => set('marketValue', v)} />}</Field>
              <Field label="Sumber / catatan nilai" hint="Mis. harga pasaran, taksiran agen">{(id) => <Input id={id} value={d.marketNote} onChange={(e) => set('marketNote', e.target.value)} />}</Field>
              <p className="text-xs text-muted sm:col-span-2">Cocok untuk properti, tanah, atau barang koleksi yang nilainya bisa naik. Nilai baru dicatat dengan tanggal hari ini; riwayat sebelumnya tetap tersimpan.</p>
            </div>
          )}
        </div>

        {preview && (
          <div className="rounded-2xl bg-cream p-4 md:p-5">
            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
              <div><dt className="text-muted">Total harga beli</dt><dd className="num mt-0.5 font-semibold">{rp(preview.purchaseTotal)}</dd></div>
              <div><dt className="text-muted">{preview.mode === 'market' ? 'Perubahan nilai' : 'Akumulasi penyusutan'}</dt><dd className="num mt-0.5 font-semibold">{preview.mode === 'market' ? rp(preview.change) : rp(preview.accumulated)}</dd></div>
              <div><dt className="text-muted">Persentase</dt><dd className={`num mt-0.5 font-semibold ${preview.change < 0 ? 'text-neg' : 'text-pos'}`}>{pct(preview.changePct)}</dd></div>
              <div><dt className="text-muted">Nilai per unit</dt><dd className="num mt-0.5 font-semibold">{rp(preview.perUnit)}</dd></div>
              <div className="col-span-2"><dt className="text-muted">Estimasi nilai total</dt><dd className="num mt-0.5 text-xl font-bold text-forest">{rp(preview.total)}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-muted">{preview.mode === 'depreciation' ? 'Estimasi nilai buku berdasarkan asumsi penyusutan, bukan harga jual pasar aktual.' : 'Nilai pasar yang kamu masukkan sendiri.'}</p>
          </div>
        )}

        <Field label="Catatan">{(id) => <Textarea id={id} value={d.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Opsional" />}</Field>
        {Object.keys(err).length > 0 && <Notice tone="warn">Periksa kembali kolom yang ditandai.</Notice>}
        <div className="flex justify-end gap-2">
          {onCancel && <Button variant="outline" onClick={onCancel}>Batal</Button>}
          <Button variant="gold" onClick={submit}>{initial ? 'Simpan perubahan' : 'Simpan aset'}</Button>
        </div>
      </div>
      <NewCategory open={newCat} onClose={() => setNewCat(false)} onCreated={(id) => { setNewCat(false); changeCategory(id); }} />
    </div>
  );
}

const ILLU: { id: IllustrationKey; label: string }[] = [
  { id: 'other', label: 'Umum' }, { id: 'camera', label: 'Kamera' }, { id: 'watch', label: 'Jam' }, { id: 'handbag', label: 'Tas' },
  { id: 'furniture', label: 'Furnitur' }, { id: 'land', label: 'Lahan' }, { id: 'silver', label: 'Logam' }, { id: 'motorcycle', label: 'Motor' },
];
function NewCategory({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const [name, setName] = useState('');
  const [illu, setIllu] = useState<IllustrationKey>('other');
  const [subs, setSubs] = useState('');
  const create = () => {
    if (!name.trim()) return;
    const id = actions.addCategory({ name: name.trim(), illustration: illu, subTypes: subs.split(',').map((s) => s.trim()).filter(Boolean).concat('Lainnya') });
    setName(''); setSubs(''); onCreated(id);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Kategori baru" footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button onClick={create} disabled={!name.trim()}>Buat kategori</Button></>}>
      <div className="space-y-4">
        <Field label="Nama kategori" required>{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Alat musik" />}</Field>
        <Field label="Jenis (pisahkan dengan koma)" hint="Opsional">{(id) => <Input id={id} value={subs} onChange={(e) => setSubs(e.target.value)} placeholder="Gitar, Piano" />}</Field>
        <div>
          <p className="mb-2 text-sm font-medium">Ilustrasi</p>
          <div className="grid grid-cols-4 gap-2">
            {ILLU.map((i) => (
              <button key={i.id} onClick={() => setIllu(i.id)} aria-pressed={illu === i.id} className={`flex flex-col items-center rounded-xl border p-2 text-xs ${illu === i.id ? 'border-forest bg-cream' : 'border-line'}`}>
                <Illustration kind={i.id} size={40} />{i.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
