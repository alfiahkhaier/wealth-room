import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { actions, useStore } from '../lib/store';
import { valuationSchedule, valueAsset, elapsedYears } from '../lib/valuation';
import { assetIllustration } from '../lib/categories';
import { dateFmt, pct, rp, rpSigned, todayISO, tone } from '../lib/format';
import { Badge, Button, ConfirmDialog, EmptyState, Field, Input, MoneyInput, Notice, Panel, SectionTitle, Sheet, toast } from '../components/ui';
import { Illustration } from '../components/Illustration';
import { ValueArea } from '../components/charts';

export default function AssetDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const asset = useStore((s) => s.assets.find((a) => a.id === id));
  const cat = useStore((s) => s.categories.find((c) => c.id === asset?.categoryId));
  const [del, setDel] = useState(false);
  const [mvOpen, setMvOpen] = useState(false);
  const now = useMemo(() => new Date(), []);
  const val = useMemo(() => (asset ? valueAsset(asset, now) : null), [asset, now]);
  const schedule = useMemo(() => (asset ? valuationSchedule(asset, now) : []), [asset, now]);

  if (!asset || !val) return <EmptyState title="Aset tidak ditemukan" text="Aset ini mungkin sudah dihapus." action={<Link to="/assets/additional"><Button>Ke daftar aset</Button></Link>} />;
  const info: [string, string][] = [
    ['Kategori', `${cat?.name ?? '—'} · ${asset.subType}`], ['Merek / model', asset.brand || '—'], ['Tanggal beli', dateFmt(asset.purchaseDate)],
    ['Umur kepemilikan', `${elapsedYears(asset.purchaseDate, now).toFixed(1)} tahun`], ['Harga beli / unit', rp(asset.purchasePrice)], ['Jumlah', `${asset.quantity} unit`], ['Total harga beli', rp(val.purchaseTotal)],
  ];
  const valuation: [string, string][] = val.mode === 'depreciation'
    ? [['Metode', asset.method === 'straight' ? 'Garis lurus' : 'Saldo menurun'], ['Rate / tahun', `${asset.ratePct}%`], ['Umur ekonomis', asset.usefulLifeYears ? `${asset.usefulLifeYears} tahun` : '—'], ['Nilai sisa / unit', rp(asset.salvageValue)], ['Akumulasi penyusutan', rp(val.accumulated)], ['Nilai / unit', rp(val.perUnit)]]
    : [['Metode', 'Nilai pasar manual'], ['Terakhir diperbarui', val.basisDate ? dateFmt(val.basisDate) : 'Belum diisi'], ['Nilai / unit', rp(val.perUnit)]];

  return (
    <div className="space-y-6">
      <button onClick={() => nav(-1)} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-forest"><ArrowLeft size={16} />Kembali</button>
      <Panel>
        <div className="flex flex-col gap-6 md:flex-row md:items-center">
          <div className="flex h-36 w-36 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-cream">
            {asset.image ? <img src={asset.image} alt={asset.name} className="h-full w-full object-cover" /> : <Illustration kind={assetIllustration(asset.subType, cat)} size={120} bg={false} />}
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2"><h1 className="font-head text-2xl font-bold text-forest">{asset.name}</h1>{asset.demo && <Badge tone="gold">DEMO</Badge>}<Badge>{val.label}</Badge></div>
            <p className="num mt-3 text-3xl font-extrabold text-forest">{rp(val.total)}</p>
            <p className={`num text-sm font-medium ${tone(val.change)}`}>{rpSigned(val.change)} ({pct(val.changePct)}) dari harga beli</p>
          </div>
          <div className="flex gap-2 md:flex-col">
            <Link to={`/assets/${asset.id}/edit`}><Button variant="outline" className="w-full"><Pencil size={15} />Edit</Button></Link>
            {val.mode === 'market' && <Button variant="gold" onClick={() => setMvOpen(true)}>Perbarui nilai</Button>}
            <Button variant="ghost" className="text-neg" onClick={() => setDel(true)}><Trash2 size={15} />Hapus</Button>
          </div>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel><SectionTitle title="Informasi pembelian" /><Dl rows={info} /></Panel>
        <Panel><SectionTitle title="Nilai & penyusutan" /><Dl rows={valuation} />
          <p className="mt-4 text-xs text-muted">{val.mode === 'depreciation' ? 'Estimasi nilai buku berdasarkan asumsi penyusutan, bukan harga jual pasar aktual. Ubah metode atau rate lewat Edit; nilai dihitung ulang otomatis.' : 'Nilai pasar dimasukkan sendiri oleh pengguna.'}</p>
        </Panel>
      </div>

      <Panel>
        <SectionTitle title="Histori nilai" sub={val.mode === 'depreciation' ? 'Nilai buku per ulang tahun pembelian, dihitung dari rumus penyusutan' : 'Harga beli dan setiap nilai pasar yang kamu catat'} />
        {schedule.length >= 2 ? <ValueArea data={schedule} color={val.change < 0 ? '#C75B52' : '#168568'} height={220} /> : <EmptyState illustration="other" title="Belum ada riwayat" text={val.mode === 'market' ? 'Perbarui nilai pasar untuk mulai membentuk riwayat.' : 'Riwayat muncul seiring waktu.'} />}
        {schedule.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-2 font-medium">Tanggal</th><th className="text-right font-medium">Nilai total</th><th className="text-right font-medium">Perubahan dari beli</th></tr></thead>
              <tbody>{schedule.map((p, i) => (
                <tr key={i} className="border-b border-line/50 last:border-0"><td className="py-2.5">{dateFmt(p.date)}</td><td className="num text-right">{rp(p.value)}</td><td className={`num text-right ${tone(p.value - val.purchaseTotal)}`}>{rpSigned(p.value - val.purchaseTotal)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {val.mode === 'market' && asset.marketHistory.some((m) => m.note) && <div className="mt-4"><Notice>{asset.marketHistory.filter((m) => m.note).map((m) => `${dateFmt(m.date)}: ${m.note}`).join(' • ')}</Notice></div>}
      </Panel>
      {asset.notes && <Panel><SectionTitle title="Catatan" /><p className="whitespace-pre-line text-sm">{asset.notes}</p></Panel>}

      <MarketValueSheet open={mvOpen} onClose={() => setMvOpen(false)} assetId={asset.id} />
      <ConfirmDialog open={del} onClose={() => setDel(false)} title="Hapus aset?" message={`"${asset.name}" akan dihapus permanen. Histori aset lain tidak terpengaruh.`} onConfirm={() => { actions.deleteAsset(asset.id); toast('Aset dihapus'); nav('/assets/additional'); }} />
    </div>
  );
}

function Dl({ rows }: { rows: [string, string][] }) {
  return <dl className="space-y-3 text-sm">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="num text-right font-medium">{v}</dd></div>)}</dl>;
}

function MarketValueSheet({ open, onClose, assetId }: { open: boolean; onClose: () => void; assetId: string }) {
  const [v, setV] = useState<number | ''>('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const save = () => {
    if (!v) return;
    actions.addMarketValue(assetId, { value: v, date, note: note.trim() });
    toast('Nilai pasar diperbarui'); setV(''); setNote(''); onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Perbarui nilai pasar" footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="gold" onClick={save} disabled={!v}>Simpan nilai</Button></>}>
      <div className="space-y-4">
        <Field label="Nilai pasar per unit" required>{(id) => <MoneyInput id={id} value={v} onChange={setV} />}</Field>
        <Field label="Tanggal penilaian" required>{(id) => <Input id={id} type="date" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
        <Field label="Sumber / catatan">{(id) => <Input id={id} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
      </div>
    </Sheet>
  );
}
