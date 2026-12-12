import { Link } from 'react-router-dom';
import { actions, useStore } from '../lib/store';
import { HAUL_DAYS, NISAB_GRAM, zakatSummary } from '../lib/zakat';
import { dateFmt, gram, rp, todayISO } from '../lib/format';
import { Badge, Button, EmptyState, Field, Input, Notice, PageHeader, Panel, SectionTitle, Segmented, Toggle } from '../components/ui';

const STATUS = {
  below: { tone: 'neutral', label: 'Belum mencapai nisab' },
  'haul-unset': { tone: 'warn', label: 'Nisab tercapai — tanggal haul belum diatur' },
  'haul-running': { tone: 'gold', label: 'Nisab tercapai, haul belum terpenuhi' },
  'haul-complete': { tone: 'pos', label: 'Haul terpenuhi' },
} as const;

export default function Zakat() {
  const s = useStore((x) => x);
  const z = zakatSummary(s.goldTx, s.prices, s.zakat, new Date());
  const st = STATUS[z.status];
  const r = 52, c = 2 * Math.PI * r;

  return (
    <div className="space-y-6">
      <PageHeader title="Zakat tracker" sub="Alat bantu estimasi zakat emas" />
      {s.goldTx.length === 0 ? <Panel><EmptyState illustration="goldbar" title="Belum ada emas tercatat" text="Catat pembelian emas untuk memantau nisab dan haul." action={<Link to="/assets/gold"><Button>Ke halaman emas</Button></Link>} /></Panel> : (
        <div className="grid gap-6 lg:grid-cols-5">
          <Panel className="lg:col-span-2">
            <div className="flex flex-col items-center text-center">
              <svg viewBox="0 0 120 120" className="h-44 w-44" role="img" aria-label={`Progres nisab ${Math.round(z.progress)}%`}>
                <circle cx="60" cy="60" r={r} fill="none" stroke="#F1EBDD" strokeWidth="10" />
                <circle cx="60" cy="60" r={r} fill="none" stroke={z.reached ? '#168568' : '#D5AF62'} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - z.progress / 100)} transform="rotate(-90 60 60)" style={{ transition: 'stroke-dashoffset .8s ease' }} />
                <text x="60" y="58" textAnchor="middle" className="num" fontSize="17" fontWeight="800" fill="#142C2B">{z.grams.toLocaleString('id-ID', { maximumFractionDigits: 1 })}/{NISAB_GRAM}</text>
                <text x="60" y="76" textAnchor="middle" fontSize="10" fill="#7D8982">gram · {Math.round(z.progress)}%</text>
              </svg>
              <div className="mt-3"><Badge tone={st.tone}>{st.label}</Badge></div>
              <dl className="mt-6 w-full space-y-3 text-left text-sm">
                <div className="flex justify-between"><dt className="text-muted">Emas diperhitungkan</dt><dd className="num font-medium">{gram(z.grams)} ({z.countedCount} transaksi)</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Nisab</dt><dd className="num font-medium">{NISAB_GRAM} gr emas murni</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Nilai (buyback)</dt><dd className="num font-medium">{rp(z.value)}</dd></div>
                {z.reached && <div className="flex justify-between"><dt className="text-muted">Estimasi zakat 2,5%</dt><dd className="num text-lg font-bold text-forest">{z.estimate === null ? 'Harga belum lengkap' : rp(z.estimate)}</dd></div>}
                {z.status === 'haul-running' && <div className="flex justify-between"><dt className="text-muted">Haul tersisa</dt><dd className="num font-medium">{z.haulRemaining} hari</dd></div>}
              </dl>
            </div>
          </Panel>
          <Panel className="lg:col-span-3">
            <SectionTitle title="Pengaturan perhitungan" />
            <div className="space-y-5">
              <Field label="Tanggal mulai haul" hint={`Tanggal emas pertama kali mencapai nisab. Haul dihitung ±${HAUL_DAYS} hari (1 tahun Hijriah).`}>{(id) => (
                <div className="flex gap-2"><Input id={id} type="date" max={todayISO()} value={s.zakat.haulStart ?? ''} onChange={(e) => actions.setZakat({ haulStart: e.target.value || null })} />
                  {s.zakat.haulStart && <Button variant="outline" onClick={() => actions.setZakat({ haulStart: null })}>Reset</Button>}</div>)}</Field>
              <div><p className="mb-2 text-sm font-medium">Cara menghitung berat</p>
                <Segmented label="Metode" value={s.zakat.method} onChange={(v) => actions.setZakat({ method: v })} options={[{ id: 'pure', label: 'Konversi ke emas murni' }, { id: 'gross', label: 'Berat kotor' }]} />
                <p className="mt-1.5 text-xs text-muted">Konversi murni: berat × karat ÷ 24.</p></div>
              <Row title="Sertakan perhiasan" text="Sebagian ulama tidak mewajibkan zakat atas perhiasan yang dipakai wajar." checked={s.zakat.includeJewelry} onChange={(v) => actions.setZakat({ includeJewelry: v })} />
              <Row title="Pengingat bulanan" text="Tampilkan status nisab & haul sekali tiap bulan saat aplikasi dibuka." checked={s.zakat.monthlyReminder} onChange={(v) => actions.setZakat({ monthlyReminder: v })} />
            </div>
          </Panel>
        </div>
      )}
      <Notice>Perhitungan ini alat bantu estimasi, bukan fatwa. Mencapai 85 gram belum tentu langsung wajib zakat: perlu terpenuhi haul dan syarat lain. Terdapat perbedaan pendapat fikih tentang jenis emas yang dizakati dan cara menghitungnya — konsultasikan dengan ustaz atau lembaga amil zakat terpercaya.</Notice>
      <Panel>
        <SectionTitle title="Riwayat pengingat" />
        {s.zakatReminders.length ? <ul className="divide-y divide-line/70">{s.zakatReminders.map((r) => <li key={r.id} className="flex justify-between gap-3 py-3 text-sm"><span>{r.status}</span><span className="shrink-0 text-xs text-muted">{dateFmt(r.at)}</span></li>)}</ul>
          : <p className="text-sm text-muted">Belum ada pengingat. Pengingat muncul setelah emas mencapai nisab.</p>}
      </Panel>
    </div>
  );
}

function Row({ title, text, checked, onChange }: { title: string; text: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <div className="flex items-center justify-between gap-4 border-t border-line pt-4"><div><p className="text-sm font-medium">{title}</p><p className="text-xs text-muted">{text}</p></div><Toggle checked={checked} onChange={onChange} label={title} /></div>;
}
