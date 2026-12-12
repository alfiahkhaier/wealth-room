import { useRef, useState } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { actions, getState, useStore } from '../lib/store';
import { GOLD_PRODUCTS, productName } from '../lib/categories';
import { toCSV, download } from '../lib/csv';
import { valueAsset, valueGoldTx } from '../lib/valuation';
import { todayISO } from '../lib/format';
import type { GoldProduct } from '../lib/types';
import { Button, ConfirmDialog, Field, Input, PageHeader, Panel, SectionTitle, Select, Toggle, toast } from '../components/ui';
import { Illustration } from '../components/Illustration';

export default function Settings() {
  const s = useStore((x) => x);
  const [name, setName] = useState(s.profile.name);
  const [email, setEmail] = useState(s.profile.email);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const hasDemo = s.assets.some((a) => a.demo) || s.goldTx.some((t) => t.demo);
  const custom = s.categories.filter((c) => !c.isDefault);

  function exportAssets() {
    const now = new Date();
    const rows = s.assets.map((a) => { const v = valueAsset(a, now); const c = s.categories.find((x) => x.id === a.categoryId);
      return { id: a.id, nama: a.name, kategori: c?.name, jenis: a.subType, merek: a.brand, tanggal_beli: a.purchaseDate, harga_beli_unit: a.purchasePrice, jumlah: a.quantity, total_beli: v.purchaseTotal, metode_valuasi: v.label, rate_pct: a.ratePct, nilai_kini: Math.round(v.total), perubahan: Math.round(v.change), demo: a.demo ? 'ya' : '' }; });
    if (!rows.length) return toast('Belum ada aset untuk diekspor', 'error');
    download(`wealthroom-aset-${todayISO()}.csv`, toCSV(rows)); toast('CSV aset diunduh');
  }
  function exportGold() {
    const rows = s.goldTx.map((t) => { const v = valueGoldTx(t, s.prices);
      return { id: t.id, tanggal: t.date, produk: productName(t.product), jenis: t.form, merek: t.brand, berat_gram: t.weightGram, karat: t.karat, harga_per_gram: t.pricePerGram, modal: v.purchase, nilai_buyback: v.value ?? '', untung_rugi: v.change ?? '', demo: t.demo ? 'ya' : '' }; });
    if (!rows.length) return toast('Belum ada transaksi emas', 'error');
    download(`wealthroom-emas-${todayISO()}.csv`, toCSV(rows)); toast('CSV transaksi emas diunduh');
  }
  async function importFile(f?: File) {
    if (!f) return;
    try { actions.importAll(await f.text()); toast('Data berhasil dipulihkan'); }
    catch (e) { toast((e as Error).message || 'File tidak valid', 'error'); }
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <SectionTitle title="Profil" />
          <div className="space-y-4">
            <Field label="Nama">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama panggilan" />}</Field>
            <Field label="Email" hint="Hanya disimpan di perangkat ini">{(id) => <Input id={id} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
            <Button onClick={() => { actions.setProfile({ name: name.trim(), email: email.trim() }); toast('Profil disimpan'); }}>Simpan profil</Button>
          </div>
        </Panel>
        <Panel>
          <SectionTitle title="Preferensi" />
          <div className="space-y-4">
            <Field label="Produk emas default">{(id) => <Select id={id} value={s.prefs.goldProduct} onChange={(e) => actions.setPrefs({ goldProduct: e.target.value as GoldProduct })}>{GOLD_PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field>
            <dl className="space-y-2 text-sm"><div className="flex justify-between"><dt className="text-muted">Mata uang</dt><dd>Rupiah (IDR)</dd></div><div className="flex justify-between"><dt className="text-muted">Satuan berat</dt><dd>Gram</dd></div><div className="flex justify-between"><dt className="text-muted">Format tanggal</dt><dd>DD MMM YYYY</dd></div></dl>
            <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
              <div><p className="text-sm font-medium">Notifikasi browser</p><p className="text-xs text-muted">Untuk pengingat harga & zakat</p></div>
              <Toggle checked={s.notifications.browser} label="Notifikasi browser" onChange={async (v) => {
                if (!v) return actions.setNotifications({ browser: false });
                if (typeof Notification === 'undefined') return toast('Tidak didukung browser ini', 'error');
                if ((await Notification.requestPermission()) === 'granted') actions.setNotifications({ browser: true }); else toast('Izin notifikasi ditolak', 'error');
              }} />
            </div>
          </div>
        </Panel>
      </div>

      <Panel>
        <SectionTitle title="Kelola data" sub="Semua data tersimpan di browser perangkat ini (localStorage). Belum tersinkron ke server." />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Button variant="outline" onClick={exportAssets}><Download size={16} />CSV aset</Button>
          <Button variant="outline" onClick={exportGold}><Download size={16} />CSV transaksi emas</Button>
          <Button variant="outline" onClick={() => { download(`wealthroom-backup-${todayISO()}.json`, JSON.stringify(getState(), null, 2), 'application/json'); toast('Cadangan diunduh'); }}><Download size={16} />Cadangan lengkap (JSON)</Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload size={16} />Pulihkan dari JSON</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => importFile(e.target.files?.[0])} />
        </div>
        <div className="mt-5 flex flex-wrap gap-3 border-t border-line pt-5">
          {hasDemo ? <Button variant="outline" onClick={() => { actions.clearDemo(); toast('Data demo dihapus'); }}>Hapus data DEMO</Button> : <Button variant="outline" onClick={() => { actions.loadDemo(); toast('Data demo dimuat'); }}>Muat data DEMO</Button>}
          <Button variant="ghost" className="text-neg" onClick={() => setConfirmReset(true)}><Trash2 size={16} />Hapus semua data</Button>
        </div>
      </Panel>

      {custom.length > 0 && (
        <Panel>
          <SectionTitle title="Kategori buatan sendiri" />
          <ul className="divide-y divide-line/70">{custom.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-3"><Illustration kind={c.illustration} size={36} /><span className="flex-1 text-sm">{c.name}</span>
              <Button size="sm" variant="ghost" onClick={() => { const ok = actions.deleteCategory(c.id); toast(ok ? 'Kategori dihapus' : 'Masih dipakai oleh aset — pindahkan asetnya dulu', ok ? 'success' : 'error'); }}>Hapus</Button></li>
          ))}</ul>
        </Panel>
      )}

      <Panel>
        <SectionTitle title="Privasi & tentang aplikasi" />
        <div className="space-y-2 text-sm text-ink">
          <p>WEALTH ROOM v1.0 — Your Assets. Your Wealth. Your Future.</p>
          <p className="text-muted">Data tidak dikirim ke server mana pun kecuali permintaan harga emas ke Netlify Function. Menghapus data browser akan menghapus data aplikasi; simpan cadangan JSON secara berkala.</p>
          <p className="text-muted">Nilai aset adalah estimasi (nilai buku atau nilai pasar yang kamu masukkan) dan bukan nasihat keuangan.</p>
        </div>
      </Panel>
      <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} title="Hapus semua data?" message="Seluruh aset, transaksi emas, harga, target, dan pengaturan di perangkat ini akan dihapus. Unduh cadangan dulu bila perlu." confirmLabel="Hapus semua" onConfirm={() => { actions.resetAll(); setName(''); setEmail(''); toast('Semua data dihapus'); }} />
    </div>
  );
}
