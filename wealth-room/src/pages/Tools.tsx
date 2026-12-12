import { Link } from 'react-router-dom';
import { Bell, ChevronRight, Goal, HandCoins } from 'lucide-react';
import { PageHeader, Panel } from '../components/ui';

const items = [
  { to: '/tools/alert', icon: Bell, title: 'Pengingat harga emas', text: 'Kabari saya saat harga naik melewati batas' },
  { to: '/tools/goals', icon: Goal, title: 'Target tabungan', text: 'Pantau progres dana pendidikan, liburan, dan lainnya' },
  { to: '/tools/zakat', icon: HandCoins, title: 'Zakat tracker', text: 'Status nisab, haul, dan estimasi zakat emas' },
];
export default function Tools() {
  return (
    <div>
      <PageHeader title="Alat keuangan" />
      <Panel pad={false}>
        <ul className="divide-y divide-line/70">
          {items.map((i) => (
            <li key={i.to}><Link to={i.to} className="flex items-center gap-4 p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cream text-forest"><i.icon size={20} /></span>
              <span className="flex-1"><span className="block font-medium">{i.title}</span><span className="text-sm text-muted">{i.text}</span></span>
              <ChevronRight size={18} className="text-muted" />
            </Link></li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
