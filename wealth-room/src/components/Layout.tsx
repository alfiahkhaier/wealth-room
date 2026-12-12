import { useState } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { Bell, Coins, Gem, Goal, HandCoins, Home, LayoutGrid, Package, Plus, Settings, Wallet, Wrench, type LucideIcon } from 'lucide-react';
import { Logo } from './Illustration';
import { useStore, storageStatus } from '../lib/store';
import { ErrorState } from './ui';

type Item = { to: string; label: string; icon: LucideIcon; end?: boolean };
const groups: { title?: string; items: Item[] }[] = [
  { items: [{ to: '/', label: 'Dashboard', icon: Home, end: true }] },
  { title: 'Aset saya', items: [
    { to: '/assets', label: 'Semua Aset', icon: LayoutGrid, end: true },
    { to: '/assets/gold', label: 'Emas & Logam Mulia', icon: Coins },
    { to: '/assets/additional', label: 'Aset Tambahan', icon: Package },
    { to: '/assets/new', label: 'Tambah Aset', icon: Plus },
  ] },
  { title: 'Alat keuangan', items: [
    { to: '/tools/alert', label: 'Pengingat Harga', icon: Bell },
    { to: '/tools/goals', label: 'Target Tabungan', icon: Goal },
    { to: '/tools/zakat', label: 'Zakat Tracker', icon: HandCoins },
  ] },
  { items: [{ to: '/settings', label: 'Pengaturan', icon: Settings }] },
];

function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-forest px-4 py-6 text-cream lg:flex">
      <div className="px-2"><Logo /></div>
      <nav className="mt-9 flex-1 space-y-6 overflow-y-auto" aria-label="Navigasi utama">
        {groups.map((g, i) => (
          <div key={i}>
            {g.title && <p className="mb-2 px-3 text-xs text-cream/45">{g.title}</p>}
            <ul className="space-y-0.5">
              {g.items.map((it) => (
                <li key={it.to}>
                  <NavLink to={it.to} end={it.end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition ${isActive ? 'bg-forest-2 text-gold-light' : 'text-cream/75 hover:bg-white/5 hover:text-cream'}`}>
                    {({ isActive }) => (<><it.icon size={18} className={isActive ? 'text-gold' : ''} />{it.label}</>)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="rounded-xl bg-forest-2 p-4 text-xs text-cream/70">
        <Gem size={16} className="mb-2 text-gold" />
        Data tersimpan di perangkat ini. Ekspor cadangan secara berkala dari Pengaturan.
      </div>
    </aside>
  );
}

const bottom: Item[] = [
  { to: '/', label: 'Dashboard', icon: Home, end: true },
  { to: '/assets', label: 'Aset', icon: Wallet },
  { to: '/assets/new', label: 'Tambah', icon: Plus },
  { to: '/tools', label: 'Tools', icon: Wrench },
  { to: '/settings', label: 'Pengaturan', icon: Settings },
];
function BottomNav() {
  const { pathname } = useLocation();
  const active = (it: Item) => (it.end ? pathname === it.to : it.to === '/assets' ? pathname.startsWith('/assets') && pathname !== '/assets/new' : pathname.startsWith(it.to));
  return (
    <nav aria-label="Navigasi bawah" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {bottom.map((it) => {
          const on = active(it);
          if (it.to === '/assets/new') return (
            <li key={it.to} className="flex justify-center"><Link to={it.to} aria-label="Tambah aset" className="-mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-forest text-gold shadow-lg ring-4 ring-cream"><Plus size={24} /></Link></li>
          );
          return (
            <li key={it.to}>
              <Link to={it.to} aria-current={on ? 'page' : undefined} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] ${on ? 'text-forest font-semibold' : 'text-muted'}`}>
                <it.icon size={20} className={on ? 'text-forest' : ''} />{it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function TopBar() {
  const name = useStore((s) => s.profile.name);
  const alerts = useStore((s) => s.alertHistory.length);
  return (
    <div className="sticky top-0 z-20 border-b border-line/70 bg-cream/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
        <div className="lg:hidden"><Logo light={false} /></div>
        <p className="hidden text-sm text-muted lg:block">Your Assets. Your Wealth. Your Future.</p>
        <div className="flex items-center gap-2">
          <Link to="/tools/alert" aria-label={`Pengingat harga, ${alerts} riwayat`} className="relative rounded-xl p-2 text-ink hover:bg-black/5">
            <Bell size={20} />{alerts > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-neg" />}
          </Link>
          <Link to="/settings" className="flex h-9 w-9 items-center justify-center rounded-full bg-forest font-head text-sm font-bold text-gold" aria-label="Profil">
            {(name || 'W').charAt(0).toUpperCase()}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function Layout() {
  useStore((s) => s); // re-render saat store berubah agar status penyimpanan terbaru tampil
  const [dismissed, setDismissed] = useState(false);
  const { loadError, saveError } = storageStatus();
  const err = saveError ?? (dismissed ? null : loadError);
  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">Lewati ke konten</a>
      <Sidebar />
      <div className="lg:pl-64">
        <TopBar />
        <main id="main" className="mx-auto max-w-6xl px-4 pb-32 pt-6 md:px-8 lg:pb-12">
          {err && <div className="mb-5"><ErrorState title="Masalah penyimpanan" text={err} onRetry={saveError ? undefined : () => setDismissed(true)} /></div>}
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
