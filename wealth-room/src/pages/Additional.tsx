import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDownUp, Plus, Search } from 'lucide-react';
import { actions, useStore } from '../lib/store';
import { useAssetRows } from '../lib/hooks';
import { assetIllustration } from '../lib/categories';
import { dateFmt, pct, rp, rpShort, tone } from '../lib/format';
import type { Asset } from '../lib/types';
import { Badge, Button, ConfirmDialog, EmptyState, Input, Panel, Select, toast } from '../components/ui';
import { Illustration } from '../components/Illustration';
import { RowActions } from './Gold';

type SortKey = 'name' | 'date' | 'value' | 'change';

export default function Additional() {
  const rows = useAssetRows();
  const categories = useStore((s) => s.categories);
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortKey>('value');
  const [dir, setDir] = useState<1 | -1>(-1);
  const [deleting, setDeleting] = useState<Asset | null>(null);
  const cat = params.get('cat') ?? 'all';

  const perCat = useMemo(() => categories.map((c) => ({ c, n: rows.filter((r) => r.asset.categoryId === c.id).length, v: rows.filter((r) => r.asset.categoryId === c.id).reduce((s, r) => s + r.val.total, 0) })), [rows, categories]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const f = rows.filter((r) => (cat === 'all' || r.asset.categoryId === cat) && (!t || `${r.asset.name} ${r.asset.brand} ${r.cat?.name}`.toLowerCase().includes(t)));
    const key = (r: (typeof rows)[number]) => sort === 'name' ? r.asset.name.toLowerCase() : sort === 'date' ? r.asset.purchaseDate : sort === 'value' ? r.val.total : r.val.changePct;
    return [...f].sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
  }, [rows, q, cat, sort, dir]);
  const th = (k: SortKey, label: string, right = false) => (
    <th className={`px-3 py-3 font-medium ${right ? 'text-right' : ''}`}>
      <button onClick={() => (sort === k ? setDir((d) => (d === 1 ? -1 : 1)) : (setSort(k), setDir(-1)))} className={`inline-flex items-center gap-1 ${sort === k ? 'text-forest' : ''}`}>{label}<ArrowDownUp size={12} /></button>
    </th>
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-head text-2xl font-bold text-forest md:text-[28px]">Aset tambahan</h1><p className="mt-1 text-[15px] text-muted">Elektronik, kendaraan, properti, dan aset selain emas</p></div>
        <Link to="/assets/new"><Button variant="gold"><Plus size={16} />Tambah aset</Button></Link>
      </header>

      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-4 md:px-0 lg:grid-cols-7">
        {perCat.map(({ c, n, v }) => (
          <button key={c.id} onClick={() => setParams(cat === c.id ? {} : { cat: c.id })} aria-pressed={cat === c.id}
            className={`min-w-[120px] rounded-2xl border bg-white p-3 text-left transition ${cat === c.id ? 'border-forest ring-1 ring-forest' : 'border-transparent shadow-soft hover:border-line'}`}>
            <Illustration kind={c.illustration} size={44} />
            <p className="mt-1.5 truncate text-sm font-medium">{c.name}</p>
            <p className="text-xs text-muted">{n ? `${n} aset · ${rpShort(v)}` : 'Kosong'}</p>
          </button>
        ))}
      </div>

      <Panel pad={false}>
        <div className="flex flex-col gap-3 p-4 md:flex-row md:p-5">
          <div className="relative flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><Input aria-label="Cari aset" placeholder="Cari nama, merek, kategori…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" /></div>
          <Select aria-label="Filter kategori" value={cat} onChange={(e) => setParams(e.target.value === 'all' ? {} : { cat: e.target.value })} className="md:w-56"><option value="all">Semua kategori</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          <Select aria-label="Urutkan" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="md:hidden"><option value="value">Nilai tertinggi</option><option value="change">Perubahan</option><option value="date">Tanggal beli</option><option value="name">Nama</option></Select>
        </div>
        {rows.length === 0 ? <EmptyState illustration="laptop" title="Belum ada aset tambahan" text="Catat laptop, kendaraan, properti, atau barang berharga lain untuk melihat estimasi nilainya." action={<Link to="/assets/new"><Button><Plus size={16} />Tambah aset</Button></Link>} />
          : list.length === 0 ? <EmptyState illustration="other" title="Tidak ada hasil" text="Coba kata kunci atau kategori lain." action={<Button variant="outline" onClick={() => { setQ(''); setParams({}); }}>Reset filter</Button>} /> : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-sm">
                <thead><tr className="border-y border-line text-left text-xs text-muted">{th('name', 'Aset')}<th className="px-3 font-medium">Kategori</th>{th('date', 'Tgl beli')}<th className="px-3 text-right font-medium">Qty</th><th className="px-3 text-right font-medium">Harga/unit</th><th className="px-3 text-right font-medium">Total beli</th><th className="px-3 text-right font-medium">Metode</th>{th('value', 'Nilai kini', true)}{th('change', 'Perubahan', true)}<th className="px-4" /></tr></thead>
                <tbody>
                  {list.map(({ asset: a, cat: c, val }) => (
                    <tr key={a.id} className="cursor-pointer border-b border-line/60 last:border-0 hover:bg-cream/50" onClick={() => nav(`/assets/${a.id}`)}>
                      <td className="px-3 py-3"><div className="flex items-center gap-3"><Illustration kind={assetIllustration(a.subType, c)} size={38} /><div><p className="font-medium">{a.name}</p><p className="text-xs text-muted">{a.brand}{a.demo && <span className="ml-1"><Badge tone="gold">DEMO</Badge></span>}</p></div></div></td>
                      <td className="px-3 text-muted">{c?.name}</td>
                      <td className="px-3">{dateFmt(a.purchaseDate, 'MMM yyyy')}</td>
                      <td className="num px-3 text-right">{a.quantity}</td>
                      <td className="num px-3 text-right">{rp(a.purchasePrice)}</td>
                      <td className="num px-3 text-right">{rp(val.purchaseTotal)}</td>
                      <td className="px-3 text-right text-xs text-muted">{val.mode === 'market' ? 'Pasar manual' : `${a.ratePct}%/th · ${a.method === 'straight' ? 'GL' : 'SM'}`}</td>
                      <td className="num px-3 text-right font-semibold text-forest">{rp(val.total)}</td>
                      <td className={`num px-3 text-right ${tone(val.change)}`}>{pct(val.changePct)}</td>
                      <td className="px-4" onClick={(e) => e.stopPropagation()}><RowActions onEdit={() => nav(`/assets/${a.id}/edit`)} onDelete={() => setDeleting(a)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="px-5 py-3 text-xs text-muted">GL = garis lurus, SM = saldo menurun. Nilai penyusutan adalah estimasi nilai buku, bukan harga jual pasar.</p>
            </div>
            <ul className="divide-y divide-line/70 lg:hidden">
              {list.map(({ asset: a, cat: c, val }) => (
                <li key={a.id}><Link to={`/assets/${a.id}`} className="flex items-center gap-3 px-4 py-3.5">
                  <Illustration kind={assetIllustration(a.subType, c)} size={48} />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{a.name}{a.quantity > 1 && <span className="text-muted"> ×{a.quantity}</span>}</p><p className="text-xs text-muted">{c?.name} · {dateFmt(a.purchaseDate, 'MMM yyyy')}</p></div>
                  <div className="text-right"><p className="num text-sm font-semibold text-forest">{rp(val.total)}</p><p className={`num text-xs ${tone(val.change)}`}>{pct(val.changePct)}</p></div>
                </Link></li>
              ))}
            </ul>
          </>
        )}
      </Panel>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} title="Hapus aset?" message={deleting ? `"${deleting.name}" akan dihapus permanen. Histori aset lain tidak terpengaruh.` : ''} onConfirm={() => { if (deleting) { actions.deleteAsset(deleting.id); toast('Aset dihapus'); } }} />
    </div>
  );
}
