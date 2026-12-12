import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, Link } from 'react-router-dom';
import { Layout } from './components/Layout';
import { EmptyState, LoadingState, Button, Toaster } from './components/ui';
import { actions, useStore } from './lib/store';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const AllAssets = lazy(() => import('./pages/AllAssets'));
const Gold = lazy(() => import('./pages/Gold'));
const Additional = lazy(() => import('./pages/Additional'));
const AddAsset = lazy(() => import('./pages/AddAsset'));
const AssetDetail = lazy(() => import('./pages/AssetDetail'));
const Tools = lazy(() => import('./pages/Tools'));
const PriceAlert = lazy(() => import('./pages/PriceAlert'));
const Goals = lazy(() => import('./pages/Goals'));
const Zakat = lazy(() => import('./pages/Zakat'));
const SettingsPage = lazy(() => import('./pages/Settings'));

function NotFound() {
  return <EmptyState title="Halaman tidak ditemukan" text="Alamat ini tidak ada di WEALTH ROOM." action={<Link to="/"><Button>Kembali ke Dashboard</Button></Link>} />;
}

export default function App() {
  const s = useStore((x) => x);
  // Snapshot harian & pengingat zakat dihitung ulang setiap data berubah.
  useEffect(() => { actions.housekeeping(); }, [s.assets, s.goldTx, s.prices, s.zakat.haulStart, s.zakat.monthlyReminder]);
  return (
    <>
      <Suspense fallback={<div className="p-8"><LoadingState rows={4} label="Memuat halaman" /></div>}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="assets" element={<AllAssets />} />
            <Route path="assets/gold" element={<Gold />} />
            <Route path="assets/additional" element={<Additional />} />
            <Route path="assets/new" element={<AddAsset />} />
            <Route path="assets/:id/edit" element={<AddAsset />} />
            <Route path="assets/:id" element={<AssetDetail />} />
            <Route path="tools" element={<Tools />} />
            <Route path="tools/alert" element={<PriceAlert />} />
            <Route path="tools/goals" element={<Goals />} />
            <Route path="tools/zakat" element={<Zakat />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
      <Toaster />
    </>
  );
}
