import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bell, Goal as GoalIcon, HandCoins, Plus } from 'lucide-react';
import { useStore, actions } from '../lib/store';
import { useWealth } from '../lib/hooks';
import { Badge, Button, EmptyState, Notice, Panel, Progress, SectionTitle, Segmented } from '../components/ui';
import { Donut, ValueArea } from '../components/charts';
import { Illustration } from '../components/Illustration';
import { GrowthLine } from '../components/Motion';
import { CHART_COLORS, productName } from '../lib/categories';
import { dateFmt, pct, rp, rpShort, rpSigned, tone } from '../lib/format';
import { goalProgress } from '../lib/valuation';
import { zakatSummary } from '../lib/zakat';

type Period = '1M' | '3M' | '6M' | '1Y' | 'ALL';
const PERIOD_DAYS: Record<Period, number> = { '1M': 31, '3M': 92, '6M': 183, '1Y': 366, ALL: 1e6 };

export default function Dashboard() {
  const w = useWealth();
  const s = useStore((x) => x);
  const [period, setPeriod] = useState<Period>('3M');
  const isDemo = s.assets.some((a) => a.demo) || s.goldTx.some((t) => t.demo);
  const empty = !s.assets.length && !s.goldTx.length;

  const perf = useMemo(() => {
    const from = new Date(Date.now() - PERIOD_DAYS[period] * 86_400_000).toISOString().slice(0, 10);
    return s.snapshots.filter((x) => x.date >= from).map((x) => ({ date: x.date, value: x.totalValue }));
  }, [s.snapshots, period]);

  const reminders = useMemo(() => {
    const out: { icon: typeof Bell; text: string; to: string }[] = [];
    const lastAlert = s.alertHistory[0];
    if (lastAlert) out.push({ icon: Bell, text: `Harga ${productName(lastAlert.product)} naik ${pct(lastAlert.changePct)} (${dateFmt(lastAlert.at)})`, to: '/tools/alert' });
    for (const g of s.goals) {
      const p = goalProgress(g, w.totalValue, new Date());
      if (!p.simulated && p.pctDone >= 80 && p.pctDone < 100) out.push({ icon: GoalIcon, text: `Target "${g.name}" sudah ${Math.round(p.pctDone)}%`, to: '/tools/goals' });
    }
    const z = zakatSummary(s.goldTx, s.prices, s.zakat, new Date());
    if (z.status === 'haul-unset') out.push({ icon: HandCoins, text: 'Emas mencapai nisab — tentukan tanggal mulai haul', to: '/tools/zakat' });
    if (z.status === 'haul-running') out.push({ icon: HandCoins, text: `Haul berjalan, sisa ${z.haulRemaining} hari`, to: '/tools/zakat' });
    if (z.status === 'haul-complete') out.push({ icon: HandCoins, text: 'Haul terpenuhi — tinjau estimasi zakat', to: '/tools/zakat' });
    return out;
  }, [s.alertHistory, s.goals, s.goldTx, s.prices, s.zakat, w.totalValue]);

  if (empty) {
    return (
      <Panel className="mt-2">
        <EmptyState illustration="goldbar" title={`Selamat datang${s.profile.name ? `, ${s.profile.name}` : ''} di WEALTH ROOM`}
          text="Catat emas dan aset pertamamu untuk melihat total kekayaan, alokasi, dan perkembangannya di satu tempat."
          action={<div className="flex flex-wrap justify-center gap-2"><Link to="/assets/new"><Button><Plus size={16} />Tambah aset pertama</Button></Link><Button variant="outline" onClick={actions.loadDemo}>Coba dengan data demo</Button></div>} />
      </Panel>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero: total kekayaan */}
      <section className="relative overflow-hidden rounded-[28px] bg-forest p-6 text-cream md:p-8">
        <GrowthLine className="pointer-events-none absolute bottom-0 right-0 h-28 w-2/3 opacity-60" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-cream/70">Selamat datang{s.profile.name ? `, ${s.profile.name}` : ''} — total nilai aset</p>
            {isDemo && <Badge tone="gold">DATA DEMO</Badge>}
          </div>
          <p className="num mt-2 text-[34px] font-extrabold leading-none md:text-5xl">{rp(w.totalValue)}</p>
          <p className={`mt-2 text-sm ${w.pl >= 0 ? 'text-[#7FD1B5]' : 'text-[#F0A29A]'}`}>{rpSigned(w.pl)} ({pct(w.plPct)}) dibanding modal</p>
          <dl className="mt-7 grid grid-cols-3 gap-4 border-t border-white/10 pt-5 md:max-w-xl">
            <div><dt className="text-xs text-cream/60">Modal pembelian</dt><dd className="num mt-1 font-semibold md:text-lg">{rpShort(w.totalPurchase)}</dd></div>
            <div><dt className="text-xs text-cream/60">Apresiasi / depresiasi</dt><dd className={`num mt-1 font-semibold md:text-lg ${w.pl >= 0 ? 'text-[#7FD1B5]' : 'text-[#F0A29A]'}`}>{rpShort(w.pl)}</dd></div>
            <div><dt className="text-xs text-cream/60">Jumlah aset</dt><dd className="num mt-1 font-semibold md:text-lg">{w.unitCount} item</dd></div>
          </dl>
        </div>
      </section>

      {w.unvalued > 0 && <Notice tone="warn">{w.unvalued} aset belum dapat dinilai (harga emas produk terkait belum tersedia atau nilai pasar belum diisi) sehingga tidak masuk total nilai. <Link to="/assets/gold" className="font-medium underline">Perbarui harga emas</Link></Notice>}

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-2">
          <SectionTitle title="Alokasi aset" sub="Berdasarkan nilai saat ini" />
          {w.totalValue > 0 ? (
            <>
              <Donut data={w.allocation.map((a) => ({ name: a.name, value: a.value }))} center={rpShort(w.totalValue)} sub="Total nilai" />
              <ul className="mt-5 space-y-2.5">
                {w.allocation.map((a, i) => (
                  <li key={a.key} className="flex items-center gap-3 text-sm">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="flex-1 text-ink">{a.name}</span>
                    <span className="num text-muted">{rpShort(a.value)}</span>
                    <span className="num w-12 text-right font-semibold text-forest">{((a.value / w.totalValue) * 100).toFixed(0)}%</span>
                  </li>
                ))}
              </ul>
            </>
          ) : <EmptyState illustration="other" title="Belum ada nilai" text="Alokasi muncul setelah aset dapat dinilai." />}
        </Panel>

        <Panel className="lg:col-span-3">
          <SectionTitle title="Performa kekayaan" sub="Dari snapshot harian yang tersimpan"
            action={<Segmented label="Periode" value={period} onChange={setPeriod} options={[{ id: '1M', label: '1B' }, { id: '3M', label: '3B' }, { id: '6M', label: '6B' }, { id: '1Y', label: '1T' }, { id: 'ALL', label: 'Semua' }]} />} />
          {isDemo ? (
            <EmptyState illustration="land" title="Grafik dinonaktifkan untuk data demo" text="Riwayat hanya dicatat dari data milikmu sendiri, agar grafik tidak berisi histori buatan." />
          ) : perf.length >= 2 ? <ValueArea data={perf} /> : (
            <EmptyState illustration="land" title="Riwayat belum cukup" text="WEALTH ROOM menyimpan satu snapshot nilai setiap hari aplikasi dibuka. Grafik tampil setelah ada minimal dua hari data." />
          )}
        </Panel>
      </div>

      <Panel>
        <SectionTitle title="Ringkasan aset" action={<Link to="/assets" className="text-sm font-medium text-forest hover:underline">Lihat semua</Link>} />
        <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1 md:grid md:grid-cols-3 md:overflow-visible lg:grid-cols-5">
          {w.allocation.map((a) => {
            const ch = a.purchase ? ((a.value - a.purchase) / a.purchase) * 100 : 0;
            return (
              <Link key={a.key} to={a.key === 'gold' ? '/assets/gold' : `/assets/additional?cat=${a.key}`} className="min-w-[150px] snap-start rounded-2xl border border-line/70 p-4 transition hover:border-forest/25">
                <Illustration kind={a.illustration} size={56} />
                <p className="mt-2 text-sm font-medium text-ink">{a.name}</p>
                <p className="num mt-0.5 font-bold text-forest">{rpShort(a.value)}</p>
                <p className={`num text-xs font-medium ${tone(ch)}`}>{pct(ch)}</p>
              </Link>
            );
          })}
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-3">
          <SectionTitle title="Aktivitas terbaru" />
          {s.activity.length ? (
            <ul className="divide-y divide-line/70">
              {s.activity.slice(0, 7).map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-3">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${a.kind === 'delete' ? 'bg-neg' : a.kind === 'alert' ? 'bg-gold' : 'bg-pos'}`} />
                  <span className="flex-1 text-sm text-ink">{a.label}</span>
                  <span className="shrink-0 text-xs text-muted">{dateFmt(a.at, 'dd MMM, HH:mm')}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">Belum ada aktivitas.</p>}
        </Panel>
        <Panel className="lg:col-span-2">
          <SectionTitle title="Pengingat penting" />
          {reminders.length ? (
            <ul className="space-y-2">
              {reminders.map((r, i) => (
                <li key={i}><Link to={r.to} className="flex items-center gap-3 rounded-xl bg-cream p-3 text-sm hover:bg-gold-light/40"><r.icon size={18} className="shrink-0 text-forest" /><span className="flex-1">{r.text}</span><ArrowUpRight size={16} className="text-muted" /></Link></li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">Tidak ada pengingat saat ini. Atur pengingat harga, target, dan zakat di menu Alat keuangan.</p>}
          {s.goals[0] && (() => { const p = goalProgress(s.goals[0], w.totalValue, new Date()); return (
            <Link to="/tools/goals" className="mt-4 block rounded-xl border border-line/70 p-4">
              <div className="flex justify-between text-sm"><span className="font-medium">{s.goals[0].name}</span><span className="num text-forest">{Math.round(p.pctDone)}%</span></div>
              <div className="mt-2"><Progress value={p.pctDone} tone="gold" /></div>
              {p.simulated && <p className="mt-1.5 text-xs text-muted">Simulasi berdasarkan total kepemilikan</p>}
            </Link>); })()}
        </Panel>
      </div>
    </div>
  );
}
