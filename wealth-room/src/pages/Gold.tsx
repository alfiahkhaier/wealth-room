import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { actions, useStore } from '../lib/store';
import { useGoldRows } from '../lib/hooks';
import { fetchGoldPrice, isStale } from '../lib/goldPrice';
import { goldPortfolio, latestQuote } from '../lib/valuation';
import { GOLD_PRODUCTS, productName } from '../lib/categories';
import { dateFmt, gram, pct, rp, rpSigned, tone } from '../lib/format';
import type { GoldProduct, GoldTx } from '../lib/types';
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, Field, LoadingState, MoneyInput, Notice, Panel, SectionTitle, Segmented, Sheet, toast } from '../components/ui';
import { ValueArea } from '../components/charts';
import { GoldTxForm } from '../components/GoldTxForm';
import { Illustration } from '../components/Illustration';

type Range = '7' | '30' | '92' | '183' | '366';

export default function Gold() {
  const prices = useStore((s) => s.prices);
  const goldTx = useStore((s) => s.goldTx);
  const defaultProduct = useStore((s) => s.prefs.goldProduct);
  const rows = useGoldRows();
  const [product, setProduct] = useState<GoldProduct>(defaultProduct);
  const [range, setRange] = useState<Range>('30');
  const [fetchState, setFetchState] = useState<{ status: 'idle' | 'loading' | 'error' | 'unconfigured'; msg?: string }>({ status: 'idle' });
  const [manualOpen, setManualOpen] = useState(false);
  const [editing, setEditing] = useState<GoldTx | null | 'new'>(null);
  const [deleting, setDeleting] = useState<GoldTx | null>(null);

  const quote = latestQuote(prices, product);
  const prev = useMemo(() => prices.filter((p) => p.product === product && quote && p.fetchedAt < quote.fetchedAt).sort((a, b) => b.fetchedAt.localeCompare(a.fetchedAt))[0], [prices, product, quote]);
  const change = quote && prev ? ((quote.sell - prev.sell) / prev.sell) * 100 : null;
  const portfolio = useMemo(() => goldPortfolio(goldTx, prices), [goldTx, prices]);
  const history = useMemo(() => {
    const from = new Date(Date.now() - Number(range) * 86_400_000).toISOString();
    return prices.filter((p) => p.product === product && p.mode !== 'demo' && p.fetchedAt >= from).sort((a, b) => a.fetchedAt.localeCompare(b.fetchedAt)).map((p) => ({ date: p.fetchedAt.slice(0, 10), value: p.sell }));
  }, [prices, product, range]);

  const refresh = useCallback(async (p: GoldProduct, signal?: AbortSignal) => {
    setFetchState({ status: 'loading' });
    const r = await fetchGoldPrice(p, signal);
    if (signal?.aborted) return;
    if (r.ok) { actions.addPrice({ product: p, sell: r.sell, buyback: r.buyback, source: r.source, mode: 'api', fetchedAt: r.fetchedAt }); setFetchState({ status: 'idle' }); toast('Harga emas diperbarui'); }
    else setFetchState({ status: r.reason === 'not-configured' ? 'unconfigured' : 'error', msg: r.message });
  }, []);
  useEffect(() => { const c = new AbortController(); refresh(product, c.signal); return () => c.abort(); }, [product, refresh]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-head text-2xl font-bold text-forest md:text-[28px]">Emas & Logam Mulia</h1><p className="mt-1 text-[15px] text-muted">Harga pasar, portofolio, dan riwayat pembelian emas</p></div>
        <Button variant="gold" onClick={() => setEditing('new')}><Plus size={16} />Catat pembelian</Button>
      </header>

      <Panel>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Segmented label="Produk emas" value={product} onChange={setProduct} options={GOLD_PRODUCTS.map((p) => ({ id: p.id, label: p.name }))} />
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => refresh(product)} disabled={fetchState.status === 'loading'}><RefreshCw size={14} className={fetchState.status === 'loading' ? 'animate-spin' : ''} />Perbarui</Button>
            <Button size="sm" variant="outline" onClick={() => setManualOpen(true)}>Input manual</Button>
          </div>
        </div>
        {fetchState.status === 'loading' && !quote ? <LoadingState rows={2} label="Mengambil harga emas" /> : quote ? (
          <div className="grid gap-6 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <div><p className="text-sm text-muted">Harga jual / gram</p><p className="num mt-1 text-3xl font-extrabold text-forest">{rp(quote.sell)}</p>{change !== null && <p className={`num text-sm font-medium ${tone(change)}`}>{pct(change)} dari data sebelumnya</p>}</div>
            <div><p className="text-sm text-muted">Harga buyback / gram</p><p className="num mt-1 text-3xl font-extrabold text-ink">{rp(quote.buyback)}</p><p className="text-sm text-muted">Dipakai untuk nilai aset</p></div>
            <div className="space-y-1 text-sm md:text-right">
              <div className="flex flex-wrap gap-1.5 md:justify-end">
                <Badge tone={quote.mode === 'api' ? 'pos' : quote.mode === 'demo' ? 'gold' : 'neutral'}>{quote.mode === 'api' ? 'Data API' : quote.mode === 'demo' ? 'DEMO' : 'Input manual'}</Badge>
                {isStale(quote.fetchedAt) && <Badge tone="warn">Kedaluwarsa</Badge>}
              </div>
              <p className="text-muted">{quote.source}</p><p className="text-muted">{dateFmt(quote.fetchedAt, 'dd MMM yyyy, HH:mm')}</p>
            </div>
          </div>
        ) : <EmptyState illustration="goldbar" title={`Belum ada harga ${productName(product)}`} text="Perbarui dari API bila sudah dikonfigurasi, atau masukkan harga jual & buyback secara manual." action={<Button onClick={() => setManualOpen(true)}>Input harga manual</Button>} />}
        {fetchState.status === 'unconfigured' && <div className="mt-4"><Notice>{fetchState.msg} {quote && 'Harga yang tampil adalah data terakhir yang tersimpan.'}</Notice></div>}
        {fetchState.status === 'error' && <div className="mt-4"><ErrorState title="Gagal memperbarui harga" text={`${fetchState.msg}${quote ? ' Menampilkan harga terakhir yang berhasil disimpan.' : ''}`} onRetry={() => refresh(product)} /></div>}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-3">
          <SectionTitle title="Pergerakan harga jual" action={<Segmented label="Rentang" value={range} onChange={setRange} options={[{ id: '7', label: '7H' }, { id: '30', label: '30H' }, { id: '92', label: '3B' }, { id: '183', label: '6B' }, { id: '366', label: '1T' }]} />} />
          {history.length >= 2 ? <ValueArea data={history} color="#D5AF62" height={220} /> : <EmptyState illustration="goldcoin" title="Riwayat harga belum cukup" text="Grafik dibentuk dari harga yang benar-benar tersimpan (API atau input manual). Butuh minimal dua data pada rentang ini." />}
        </Panel>
        <Panel className="lg:col-span-2">
          <SectionTitle title="Portofolio emas" />
          <dl className="space-y-3.5 text-sm">
            <Row k="Total berat" v={gram(portfolio.weight)} />
            <Row k="Modal pembelian" v={rp(portfolio.purchase)} />
            <Row k="Nilai saat ini (buyback)" v={rp(portfolio.value)} strong />
            <Row k="Untung / rugi" v={`${rpSigned(portfolio.pl)} (${pct(portfolio.plPct)})`} cls={tone(portfolio.pl)} />
          </dl>
          {portfolio.unvaluedCount > 0 && <p className="mt-4 text-xs text-warn">{portfolio.unvaluedCount} transaksi belum dinilai karena harga produknya belum tersedia.</p>}
          <Link to="/tools/zakat" className="mt-5 block text-sm font-medium text-forest hover:underline">Lihat status nisab zakat</Link>
        </Panel>
      </div>

      <Panel pad={false}>
        <div className="p-5 pb-0 md:p-6 md:pb-0"><SectionTitle title="Riwayat pembelian" sub={`${rows.length} transaksi`} /></div>
        {rows.length === 0 ? <EmptyState illustration="goldbar" title="Belum ada pembelian emas" text="Catat pembelian pertama untuk menghitung nilai dan untung/rugi emasmu." action={<Button onClick={() => setEditing('new')}><Plus size={16} />Catat pembelian</Button>} /> : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="px-6 py-3 font-medium">Tanggal</th><th className="px-3 font-medium">Produk</th><th className="px-3 text-right font-medium">Berat</th><th className="px-3 text-right font-medium">Harga/gr</th><th className="px-3 text-right font-medium">Modal</th><th className="px-3 text-right font-medium">Nilai kini</th><th className="px-3 text-right font-medium">P/L</th><th className="px-6" /></tr></thead>
                <tbody>
                  {rows.map(({ tx, val }) => (
                    <tr key={tx.id} className="border-b border-line/60 last:border-0">
                      <td className="px-6 py-3.5">{dateFmt(tx.date)}{tx.demo && <span className="ml-1.5"><Badge tone="gold">DEMO</Badge></span>}</td>
                      <td className="px-3">{productName(tx.product)} · <span className="text-muted">{tx.form}</span></td>
                      <td className="num px-3 text-right">{gram(tx.weightGram)}</td>
                      <td className="num px-3 text-right">{rp(tx.pricePerGram)}</td>
                      <td className="num px-3 text-right">{rp(val.purchase)}</td>
                      <td className="num px-3 text-right font-semibold text-forest">{val.value === null ? '—' : rp(val.value)}</td>
                      <td className={`num px-3 text-right ${tone(val.change ?? 0)}`}>{val.changePct === null ? '—' : pct(val.changePct)}</td>
                      <td className="px-6 text-right"><RowActions onEdit={() => setEditing(tx)} onDelete={() => setDeleting(tx)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line/70 md:hidden">
              {rows.map(({ tx, val }) => (
                <li key={tx.id} className="flex items-center gap-3 px-5 py-4">
                  <Illustration kind={tx.form === 'koin' ? 'goldcoin' : 'goldbar'} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{gram(tx.weightGram)} · {productName(tx.product)}</p>
                    <p className="text-xs text-muted">{dateFmt(tx.date)} · modal {rp(val.purchase)}</p>
                  </div>
                  <div className="text-right"><p className="num text-sm font-semibold text-forest">{val.value === null ? '—' : rp(val.value)}</p><p className={`num text-xs ${tone(val.change ?? 0)}`}>{val.changePct === null ? 'belum dinilai' : pct(val.changePct)}</p></div>
                  <RowActions onEdit={() => setEditing(tx)} onDelete={() => setDeleting(tx)} />
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Catat pembelian emas' : 'Edit transaksi emas'}>
        {editing !== null && <GoldTxForm initial={editing === 'new' ? undefined : editing} onCancel={() => setEditing(null)} onDone={() => { toast(editing === 'new' ? 'Emas tersimpan' : 'Perubahan tersimpan'); setEditing(null); }} />}
      </Sheet>
      <ManualPrice open={manualOpen} product={product} onClose={() => setManualOpen(false)} />
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} title="Hapus transaksi emas?" message={deleting ? `Transaksi ${gram(deleting.weightGram)} tanggal ${dateFmt(deleting.date)} akan dihapus. Data aset lain tidak terpengaruh.` : ''} onConfirm={() => { if (deleting) { actions.deleteGoldTx(deleting.id); toast('Transaksi dihapus'); } }} />
    </div>
  );
}

function Row({ k, v, strong, cls = '' }: { k: string; v: string; strong?: boolean; cls?: string }) {
  return <div className="flex items-baseline justify-between gap-3"><dt className="text-muted">{k}</dt><dd className={`num text-right ${strong ? 'text-lg font-bold text-forest' : 'font-medium'} ${cls}`}>{v}</dd></div>;
}
export function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex shrink-0 justify-end gap-1">
      <button onClick={onEdit} aria-label="Edit" className="rounded-lg p-2 text-muted hover:bg-cream hover:text-forest"><Pencil size={16} /></button>
      <button onClick={onDelete} aria-label="Hapus" className="rounded-lg p-2 text-muted hover:bg-neg/10 hover:text-neg"><Trash2 size={16} /></button>
    </div>
  );
}

function ManualPrice({ open, product, onClose }: { open: boolean; product: GoldProduct; onClose: () => void }) {
  const [sell, setSell] = useState<number | ''>('');
  const [buy, setBuy] = useState<number | ''>('');
  const [source, setSource] = useState('');
  const [err, setErr] = useState('');
  const save = () => {
    if (!sell || !buy) return setErr('Harga jual dan buyback wajib diisi');
    if (buy > sell) return setErr('Harga buyback biasanya lebih rendah dari harga jual — periksa kembali');
    actions.addPrice({ product, sell, buyback: buy, source: source.trim() || 'Input manual pengguna', mode: 'manual', fetchedAt: new Date().toISOString() });
    toast('Harga tersimpan'); setSell(''); setBuy(''); setSource(''); setErr(''); onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={`Input harga ${productName(product)}`} footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="gold" onClick={save}>Simpan harga</Button></>}>
      <div className="space-y-4">
        <Field label="Harga jual per gram" required>{(id) => <MoneyInput id={id} value={sell} onChange={setSell} />}</Field>
        <Field label="Harga buyback per gram" required>{(id) => <MoneyInput id={id} value={buy} onChange={setBuy} />}</Field>
        <Field label="Sumber" hint="Contoh: situs resmi penyedia, tanggal & jam dilihat">{(id) => <input id={id} className="h-11 w-full rounded-xl border border-line px-3.5" value={source} onChange={(e) => setSource(e.target.value)} />}</Field>
        {err && <p className="text-sm text-neg" role="alert">{err}</p>}
      </div>
    </Sheet>
  );
}
