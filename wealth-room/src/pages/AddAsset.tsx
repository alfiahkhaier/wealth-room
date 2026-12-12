import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../lib/store';
import { AssetForm } from '../components/AssetForm';
import { GoldTxForm } from '../components/GoldTxForm';
import { Button, EmptyState, PageHeader, Panel, Segmented, SuccessPanel } from '../components/ui';

export default function AddAsset() {
  const { id } = useParams();
  const nav = useNavigate();
  const editing = useStore((s) => (id ? s.assets.find((a) => a.id === id) : undefined));
  const [kind, setKind] = useState<'asset' | 'gold'>('asset');
  const [saved, setSaved] = useState<{ kind: 'asset' | 'gold'; id: string } | null>(null);
  const [formKey, setFormKey] = useState(0);

  if (id && !editing) return <EmptyState title="Aset tidak ditemukan" text="Aset ini mungkin sudah dihapus." action={<Link to="/assets/additional"><Button>Ke daftar aset</Button></Link>} />;

  if (saved) return (
    <Panel>
      <SuccessPanel title={editing ? 'Perubahan tersimpan' : 'Aset tersimpan'} text="Total kekayaan di dashboard sudah diperbarui."
        actions={<>
          {saved.kind === 'asset' ? <Link to={`/assets/${saved.id}`}><Button>Lihat detail</Button></Link> : <Link to="/assets/gold"><Button>Lihat portofolio emas</Button></Link>}
          {!editing && <Button variant="outline" onClick={() => { setSaved(null); setFormKey((k) => k + 1); }}>Tambah lagi</Button>}
          <Link to="/"><Button variant="ghost">Ke dashboard</Button></Link>
        </>} />
    </Panel>
  );

  return (
    <div>
      <PageHeader title={editing ? `Edit ${editing.name}` : 'Tambah aset baru'} sub={editing ? 'Harga beli historis tetap tersimpan; nilai dihitung ulang otomatis.' : 'Isi detail aset kamu'}
        action={!editing && <Segmented label="Jenis aset" value={kind} onChange={setKind} options={[{ id: 'asset', label: 'Aset tambahan' }, { id: 'gold', label: 'Emas' }]} />} />
      <Panel>
        {kind === 'gold' && !editing
          ? <GoldTxForm key={`g${formKey}`} onDone={(gid) => setSaved({ kind: 'gold', id: gid })} onCancel={() => nav(-1)} />
          : <AssetForm key={`a${formKey}`} initial={editing} onDone={(aid) => setSaved({ kind: 'asset', id: aid })} onCancel={() => nav(-1)} />}
      </Panel>
    </div>
  );
}
