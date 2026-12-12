import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { actions, useStore } from '../lib/store';
import { useWealth } from '../lib/hooks';
import { goalProgress } from '../lib/valuation';
import { gram, rp } from '../lib/format';
import type { Goal } from '../lib/types';
import { Badge, Button, ConfirmDialog, EmptyState, Field, Input, MoneyInput, PageHeader, Panel, Progress, Select, Sheet, Textarea, toast } from '../components/ui';
import { Illustration } from '../components/Illustration';
import { SuccessMark } from '../components/Motion';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export default function Goals() {
  const goals = useStore((s) => s.goals);
  const w = useWealth();
  const [editing, setEditing] = useState<Goal | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Goal | null>(null);
  const now = new Date();
  const simulatedCount = goals.filter((g) => g.allocatedAmount <= 0).length;

  return (
    <div className="space-y-6">
      <PageHeader title="Target tabungan" sub="Rencanakan dan pantau tujuan keuanganmu" action={<Button variant="gold" onClick={() => setEditing('new')}><Plus size={16} />Buat target</Button>} />
      {simulatedCount > 1 && <p className="text-sm text-muted">{simulatedCount} target belum punya alokasi dana, sehingga progresnya dihitung dari total kekayaan yang sama (simulasi, bukan pencapaian nyata masing-masing).</p>}
      {goals.length === 0 ? <Panel><EmptyState illustration="land" title="Belum ada target" text="Buat target seperti dana pendidikan, liburan, atau dana darurat." action={<Button onClick={() => setEditing('new')}><Plus size={16} />Buat target</Button>} /></Panel> : (
        <div className="grid gap-5 md:grid-cols-2">
          {goals.map((g) => {
            const p = goalProgress(g, w.totalValue, now);
            const done = p.pctDone >= 100;
            return (
              <Panel key={g.id}>
                <div className="flex items-start gap-4">
                  {done ? <SuccessMark size={56} /> : <Illustration kind="land" size={56} />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2"><h3 className="font-head font-bold text-forest">{g.name}</h3>
                      <div className="flex"><button aria-label="Edit target" onClick={() => setEditing(g)} className="rounded-lg p-1.5 text-muted hover:bg-cream"><Pencil size={15} /></button><button aria-label="Hapus target" onClick={() => setDeleting(g)} className="rounded-lg p-1.5 text-muted hover:bg-neg/10 hover:text-neg"><Trash2 size={15} /></button></div></div>
                    {g.description && <p className="text-sm text-muted">{g.description}</p>}
                  </div>
                </div>
                <p className="num mt-4 text-sm"><b className="text-lg text-forest">{rp(p.current)}</b> <span className="text-muted">/ {rp(g.targetAmount)}</span></p>
                <div className="mt-2 flex items-center gap-3"><Progress value={p.pctDone} tone={done ? 'pos' : 'gold'} /><span className="num w-12 text-right text-sm font-semibold">{Math.round(p.pctDone)}%</span></div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                  <span>Tenggat {MONTHS[g.targetMonth - 1]} {g.targetYear}</span>
                  {!done && <span>Sisa {rp(p.remaining)}</span>}
                  {!done && p.monthsLeft > 0 && <span>±{rp(p.perMonth)}/bulan agar tepat waktu</span>}
                  {!done && p.monthsLeft <= 0 && <span className="text-neg">Tenggat terlewati</span>}
                  {g.targetGoldGram ? <span>Target emas {gram(g.targetGoldGram)} (saat ini {gram(w.gold.weight)})</span> : null}
                </div>
                {p.simulated && <div className="mt-3"><Badge tone="warn">Simulasi berdasarkan total kepemilikan</Badge></div>}
              </Panel>
            );
          })}
        </div>
      )}
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Target baru' : 'Edit target'}>
        {editing !== null && <GoalForm initial={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Sheet>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} title="Hapus target?" message={`Target "${deleting?.name}" akan dihapus. Aset kamu tidak terpengaruh.`} onConfirm={() => { if (deleting) { actions.deleteGoal(deleting.id); toast('Target dihapus'); } }} />
    </div>
  );
}

function GoalForm({ initial, onDone }: { initial?: Goal; onDone: () => void }) {
  const y = new Date().getFullYear();
  const [g, setG] = useState({ name: initial?.name ?? '', description: initial?.description ?? '', targetAmount: (initial?.targetAmount ?? '') as number | '', targetGoldGram: initial?.targetGoldGram ? String(initial.targetGoldGram) : '', targetMonth: initial?.targetMonth ?? 12, targetYear: initial?.targetYear ?? y + 1, allocatedAmount: (initial?.allocatedAmount || '') as number | '', notes: initial?.notes ?? '' });
  const [err, setErr] = useState('');
  const save = () => {
    if (!g.name.trim() || !g.targetAmount) return setErr('Nama dan jumlah target wajib diisi');
    actions.saveGoal({ id: initial?.id, name: g.name.trim(), description: g.description.trim(), targetAmount: g.targetAmount, targetGoldGram: g.targetGoldGram ? Number(g.targetGoldGram.replace(',', '.')) : null, targetMonth: g.targetMonth, targetYear: g.targetYear, allocatedAmount: Number(g.allocatedAmount) || 0, notes: g.notes.trim() });
    toast(initial ? 'Target diperbarui' : 'Target dibuat'); onDone();
  };
  return (
    <div className="space-y-4">
      <Field label="Nama target" required>{(id) => <Input id={id} value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} placeholder="Dana pendidikan" />}</Field>
      <Field label="Deskripsi">{(id) => <Input id={id} value={g.description} onChange={(e) => setG({ ...g, description: e.target.value })} />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Jumlah target" required>{(id) => <MoneyInput id={id} value={g.targetAmount} onChange={(v) => setG({ ...g, targetAmount: v })} />}</Field>
        <Field label="Target emas (gram)" hint="Opsional">{(id) => <Input id={id} inputMode="decimal" value={g.targetGoldGram} onChange={(e) => setG({ ...g, targetGoldGram: e.target.value })} />}</Field>
        <Field label="Bulan target">{(id) => <Select id={id} value={g.targetMonth} onChange={(e) => setG({ ...g, targetMonth: Number(e.target.value) })}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</Select>}</Field>
        <Field label="Tahun target">{(id) => <Select id={id} value={g.targetYear} onChange={(e) => setG({ ...g, targetYear: Number(e.target.value) })}>{Array.from({ length: 30 }, (_, i) => y + i).map((v) => <option key={v}>{v}</option>)}</Select>}</Field>
      </div>
      <Field label="Dana yang sudah dialokasikan" hint="Kosongkan untuk melihat simulasi dari total kekayaan">{(id) => <MoneyInput id={id} value={g.allocatedAmount} onChange={(v) => setG({ ...g, allocatedAmount: v })} />}</Field>
      <Field label="Catatan">{(id) => <Textarea id={id} value={g.notes} onChange={(e) => setG({ ...g, notes: e.target.value })} />}</Field>
      {err && <p className="text-sm text-neg" role="alert">{err}</p>}
      <div className="flex justify-end gap-2"><Button variant="outline" onClick={onDone}>Batal</Button><Button variant="gold" onClick={save}>Simpan target</Button></div>
    </div>
  );
}
