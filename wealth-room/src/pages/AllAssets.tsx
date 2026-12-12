import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { useAssetRows, useGoldRows, useWealth } from '../lib/hooks';
import { assetIllustration, productName } from '../lib/categories';
import { dateFmt, gram, pct, rp, tone } from '../lib/format';
import { Button, EmptyState, Input, Panel, Segmented } from '../components/ui';
import { Illustration } from '../components/Illustration';

type Row = { key: string; to: string; illu: string; name: string; sub: string; group: 'gold' | 'other'; value: number | null; change: number | null };

export default function AllAssets() {
  const gold = useGoldRows(), assets = useAssetRows(), w = useWealth();
  const [filter, setFilter] = useState<'all' | 'gold' | 'other'>('all');
  const [q, setQ] = useState('');
  const rows = useMemo<Row[]>(() => [
    ...gold.map(({ tx, val }) => ({ key: tx.id, to: '/assets/gold', illu: tx.form === 'koin' ? 'goldcoin' : 'goldbar', name: `Emas ${productName(tx.product)} ${gram(tx.weightGram)}`, sub: `Emas · ${dateFmt(tx.date)}`, group: 'gold' as const, value: val.value, change: val.changePct })),
    ...assets.map(({ asset: a, cat, val }) => ({ key: a.id, to: `/assets/${a.id}`, illu: assetIllustration(a.subType, cat), name: a.name, sub: `${cat?.name ?? 'Lainnya'} · ${dateFmt(a.purchaseDate)}`, group: 'other' as const, value: val.known ? val.total : null, change: val.changePct })),
  ].filter((r) => (filter === 'all' || r.group === filter) && r.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => (b.value ?? 0) - (a.value ?? 0)), [gold, assets, filter, q]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-head text-2xl font-bold text-forest md:text-[28px]">Semua aset</h1><p className="mt-1 text-[15px] text-muted">{w.unitCount} item · total {rp(w.totalValue)}</p></div>
        <Link to="/assets/new"><Button variant="gold"><Plus size={16} />Tambah aset</Button></Link>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/assets/gold" className="flex items-center gap-4 rounded-xl2 bg-white p-4 shadow-soft hover:ring-1 hover:ring-line"><Illustration kind="goldbar" size={56} /><div><p className="font-head font-bold text-forest">Emas & logam mulia</p><p className="num text-sm text-muted">{rp(w.gold.value)} · {gram(w.gold.weight)}</p></div></Link>
        <Link to="/assets/additional" className="flex items-center gap-4 rounded-xl2 bg-white p-4 shadow-soft hover:ring-1 hover:ring-line"><Illustration kind="house" size={56} /><div><p className="font-head font-bold text-forest">Aset tambahan</p><p className="num text-sm text-muted">{rp(w.assetsValue)} · {assets.length} aset</p></div></Link>
      </div>
      <Panel pad={false}>
        <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:p-5">
          <div className="relative flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><Input aria-label="Cari aset" placeholder="Cari aset…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" /></div>
          <Segmented label="Filter" value={filter} onChange={setFilter} options={[{ id: 'all', label: 'Semua' }, { id: 'gold', label: 'Emas' }, { id: 'other', label: 'Aset lain' }]} />
        </div>
        {rows.length === 0 ? <EmptyState illustration="other" title={q || filter !== 'all' ? 'Tidak ada hasil' : 'Belum ada aset'} text={q || filter !== 'all' ? 'Ubah pencarian atau filter.' : 'Mulai dengan mencatat emas atau aset lain.'} action={<Link to="/assets/new"><Button>Tambah aset</Button></Link>} /> : (
          <ul className="divide-y divide-line/70 border-t border-line">
            {rows.map((r) => (
              <li key={r.key}><Link to={r.to} className="flex items-center gap-3 px-4 py-3.5 hover:bg-cream/50 md:px-6">
                <Illustration kind={r.illu} size={46} />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{r.name}</p><p className="text-xs text-muted">{r.sub}</p></div>
                <div className="text-right"><p className="num text-sm font-semibold text-forest">{r.value === null ? 'Belum dinilai' : rp(r.value)}</p>{r.change !== null && r.value !== null && <p className={`num text-xs ${tone(r.change)}`}>{pct(r.change)}</p>}</div>
              </Link></li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
