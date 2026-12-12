import { useState } from 'react';
import { BellRing } from 'lucide-react';
import { actions, useStore } from '../lib/store';
import { GOLD_PRODUCTS, productName } from '../lib/categories';
import { checkPriceAlert, latestQuote } from '../lib/valuation';
import { dateFmt, pct, rp } from '../lib/format';
import { Button, EmptyState, Field, Input, Notice, PageHeader, Panel, SectionTitle, Select, Toggle, toast } from '../components/ui';
import type { GoldProduct } from '../lib/types';

export default function PriceAlert() {
  const alert = useStore((s) => s.alert);
  const history = useStore((s) => s.alertHistory);
  const prices = useStore((s) => s.prices);
  const notif = useStore((s) => s.notifications);
  const [custom, setCustom] = useState(![3, 5, 10].includes(alert.thresholdPct) ? String(alert.thresholdPct) : '');
  const q = latestQuote(prices, alert.product);
  const check = checkPriceAlert(prices.filter((p) => p.mode !== 'demo'), alert.product, alert.thresholdPct, history.map((h) => h.key));
  const permission = typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;

  async function enableBrowser(v: boolean) {
    if (!v) return actions.setNotifications({ browser: false });
    if (typeof Notification === 'undefined') return toast('Browser ini tidak mendukung notifikasi', 'error');
    const p = await Notification.requestPermission();
    if (p === 'granted') { actions.setNotifications({ browser: true }); toast('Notifikasi browser aktif'); }
    else toast('Izin notifikasi ditolak', 'error');
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Pengingat harga emas" sub="Bandingkan harga jual terbaru dengan harga hari sebelumnya untuk produk yang sama" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3"><span className={`flex h-11 w-11 items-center justify-center rounded-xl ${alert.enabled ? 'bg-gold-light/60 text-forest' : 'bg-cream text-muted'}`}><BellRing size={20} className={alert.enabled ? 'origin-top animate-[wr-float_1s_ease-in-out_1]' : ''} /></span><div><p className="font-medium">Aktifkan pengingat</p><p className="text-sm text-muted">{alert.enabled ? 'Aktif' : 'Nonaktif'}</p></div></div>
            <Toggle checked={alert.enabled} onChange={(v) => actions.setAlert({ enabled: v })} label="Aktifkan pengingat harga" />
          </div>
          <div className="mt-6 space-y-5">
            <Field label="Produk emas">{(id) => <Select id={id} value={alert.product} onChange={(e) => actions.setAlert({ product: e.target.value as GoldProduct })}>{GOLD_PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field>
            <div>
              <p className="mb-2 text-sm font-medium">Kabari jika harga naik ≥</p>
              <div className="flex flex-wrap gap-2">
                {[3, 5, 10].map((n) => <button key={n} onClick={() => { actions.setAlert({ thresholdPct: n }); setCustom(''); }} aria-pressed={alert.thresholdPct === n} className={`h-10 rounded-xl px-4 text-sm font-medium ${alert.thresholdPct === n ? 'bg-forest text-cream' : 'bg-cream text-ink'}`}>{n}%</button>)}
                <div className="flex items-center gap-1.5"><Input aria-label="Persentase custom" inputMode="decimal" placeholder="Custom" value={custom} onChange={(e) => setCustom(e.target.value)} className="h-10 w-24" />
                  <Button size="sm" variant="outline" onClick={() => { const n = Number(custom.replace(',', '.')); if (n > 0 && n <= 100) { actions.setAlert({ thresholdPct: n }); toast(`Batas ${n}% disimpan`); } else toast('Isi persentase 0–100', 'error'); }}>Set</Button></div>
              </div>
            </div>
          </div>
        </Panel>
        <Panel>
          <SectionTitle title="Status saat ini" />
          {q ? (
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Harga jual terbaru</dt><dd className="num font-medium">{rp(q.sell)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Harga hari sebelumnya</dt><dd className="num font-medium">{check ? rp(check.ref.sell) : 'Belum ada'}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Perubahan</dt><dd className="num font-medium">{check ? pct(check.changePct) : '—'}</dd></div>
            </dl>
          ) : <p className="text-sm text-muted">Belum ada harga {productName(alert.product)}. Perbarui di halaman Emas.</p>}
          <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-5">
            <div><p className="text-sm font-medium">Notifikasi browser</p><p className="text-xs text-muted">{permission === 'denied' ? 'Diblokir di pengaturan browser' : permission === 'unsupported' ? 'Tidak didukung browser ini' : 'Tampil saat aplikasi terbuka'}</p></div>
            <Toggle checked={notif.browser} onChange={enableBrowser} label="Notifikasi browser" />
          </div>
        </Panel>
      </div>
      <Notice>Pemeriksaan berjalan setiap kali harga baru tersimpan (saat halaman Emas dibuka, tombol Perbarui, atau input manual). Satu alert per produk per hari per batas, sehingga tidak ada notifikasi ganda. Pemeriksaan terjadwal di server saat aplikasi ditutup belum aktif — butuh Netlify Scheduled Function dan database (lihat README).</Notice>
      <Panel>
        <SectionTitle title="Riwayat alert" />
        {history.length ? (
          <ul className="divide-y divide-line/70">{history.map((h) => (
            <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span>Harga {productName(h.product)} naik <b className="num text-pos">{pct(h.changePct)}</b> · {rp(h.refPrice)} → {rp(h.newPrice)}</span><span className="text-xs text-muted">{dateFmt(h.at, 'dd MMM yyyy, HH:mm')}</span></li>
          ))}</ul>
        ) : <EmptyState illustration="goldcoin" title="Belum ada alert" text="Alert akan tercatat di sini saat kenaikan harga melewati batas yang kamu atur." />}
      </Panel>
    </div>
  );
}
