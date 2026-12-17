import { useSyncExternalStore } from 'react';
import type { Activity, Asset, Category, Goal, GoldTx, MarketEntry, PriceQuote, State } from './types';
import { DEFAULT_CATEGORIES, productName } from './categories';
import { checkPriceAlert, upsertSnapshot, wealthSummary } from './valuation';
import { zakatSummary } from './zakat';
import { rp, todayISO, uid, pct } from './format';
import { demoData } from './demo';

const KEY = 'wealthroom:v1';

export const initialState = (): State => ({
  version: 1,
  profile: { name: '', email: '' },
  prefs: { goldProduct: 'antam', dateFormat: 'dd MMM yyyy' },
  notifications: { inApp: true, browser: false },
  goldTx: [], prices: [], categories: DEFAULT_CATEGORIES, assets: [], activity: [], snapshots: [],
  alert: { enabled: true, thresholdPct: 5, product: 'antam' }, alertHistory: [],
  goals: [],
  zakat: { includeJewelry: false, method: 'pure', haulStart: null, monthlyReminder: true, lastReminder: null },
  zakatReminders: [],
});

let loadError: string | null = null;
function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as Partial<State>;
    if (parsed.version !== 1) throw new Error('Versi data tidak dikenali');
    return { ...initialState(), ...parsed } as State;
  } catch (e) {
    loadError = `Data tersimpan tidak dapat dibaca (${(e as Error).message}). Salinan disimpan sebagai cadangan.`;
    try { const raw = localStorage.getItem(KEY); if (raw) localStorage.setItem(`${KEY}:backup`, raw); } catch { /* abaikan */ }
    return initialState();
  }
}

let state: State = typeof localStorage !== 'undefined' ? load() : initialState();
let saveError: string | null = null;
const listeners = new Set<() => void>();

function commit(next: State) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveError = null; }
  catch (e) { saveError = `Gagal menyimpan ke perangkat: ${(e as Error).message}`; }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function useStore<T>(sel: (s: State) => T): T { return useSyncExternalStore(subscribe, () => sel(state)); }
export const getState = () => state;
export const storageStatus = () => ({ loadError, saveError });
export const clearLoadError = () => { loadError = null; listeners.forEach((l) => l()); };

const now = () => new Date().toISOString();
function log(s: State, a: Omit<Activity, 'id' | 'at'>): Activity[] {
  return [{ id: uid(), at: now(), ...a }, ...s.activity].slice(0, 300);
}

function notifyBrowser(title: string, body: string) {
  if (!state.notifications.browser || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try { new Notification(title, { body, icon: '/favicon.svg' }); } catch { /* abaikan */ }
}

export const actions = {
  // ---- Emas ----
  addGoldTx(input: Omit<GoldTx, 'id' | 'createdAt' | 'updatedAt'>) {
    const tx: GoldTx = { ...input, id: uid(), createdAt: now(), updatedAt: now() };
    commit({ ...state, goldTx: [...state.goldTx, tx], activity: log(state, { kind: 'add', module: 'gold', refId: tx.id, label: `Emas ${productName(tx.product)} ${tx.weightGram} gr ditambahkan` }) });
    return tx.id;
  },
  updateGoldTx(id: string, patch: Partial<GoldTx>) {
    commit({ ...state, goldTx: state.goldTx.map((t) => (t.id === id ? { ...t, ...patch, id, updatedAt: now() } : t)), activity: log(state, { kind: 'edit', module: 'gold', refId: id, label: 'Transaksi emas diperbarui' }) });
  },
  deleteGoldTx(id: string) {
    const t = state.goldTx.find((x) => x.id === id);
    commit({ ...state, goldTx: state.goldTx.filter((x) => x.id !== id), activity: log(state, { kind: 'delete', module: 'gold', refId: id, label: `Transaksi emas ${t ? t.weightGram + ' gr' : ''} dihapus` }) });
  },
  addPrice(q: Omit<PriceQuote, 'id'>) {
    const quote: PriceQuote = { ...q, id: uid() };
    let next: State = { ...state, prices: [...state.prices, quote].slice(-2000), activity: log(state, { kind: 'price', module: 'gold', label: `Harga ${productName(q.product)} diperbarui (${{ api: 'API', manual: 'input manual', demo: 'demo', news: 'berita' }[q.mode]})` }) };
    if (next.alert.enabled && next.alert.product === q.product && q.mode !== 'demo') {
      const r = checkPriceAlert(next.prices, q.product, next.alert.thresholdPct, next.alertHistory.map((h) => h.key));
      if (r?.triggered) {
        next = { ...next, alertHistory: [{ id: uid(), at: now(), product: q.product, changePct: r.changePct, refPrice: r.ref.sell, newPrice: r.latest.sell, key: r.key }, ...next.alertHistory] };
        next = { ...next, activity: log(next, { kind: 'alert', module: 'alert', label: `Harga emas ${productName(q.product)} naik ${pct(r.changePct)}` }) };
        notifyBrowser('WEALTH ROOM — Harga emas naik', `${productName(q.product)} naik ${pct(r.changePct)} menjadi ${rp(r.latest.sell)}/gr`);
      }
    }
    commit(next);
  },
  setAlert(patch: Partial<State['alert']>) { commit({ ...state, alert: { ...state.alert, ...patch } }); },

  // ---- Aset tambahan ----
  addAsset(input: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>) {
    const a: Asset = { ...input, id: uid(), createdAt: now(), updatedAt: now() };
    commit({ ...state, assets: [...state.assets, a], activity: log(state, { kind: 'add', module: 'asset', refId: a.id, label: `${a.name} ditambahkan` }) });
    return a.id;
  },
  updateAsset(id: string, patch: Partial<Asset>) {
    const a = state.assets.find((x) => x.id === id);
    commit({ ...state, assets: state.assets.map((x) => (x.id === id ? { ...x, ...patch, id, updatedAt: now() } : x)), activity: log(state, { kind: 'edit', module: 'asset', refId: id, label: `${a?.name ?? 'Aset'} diperbarui` }) });
  },
  addMarketValue(id: string, entry: MarketEntry) {
    const a = state.assets.find((x) => x.id === id);
    if (!a) return;
    commit({ ...state, assets: state.assets.map((x) => (x.id === id ? { ...x, marketHistory: [...x.marketHistory, entry].sort((p, q) => p.date.localeCompare(q.date)), updatedAt: now() } : x)), activity: log(state, { kind: 'edit', module: 'asset', refId: id, label: `Nilai pasar ${a.name} diperbarui` }) });
  },
  deleteAsset(id: string) {
    const a = state.assets.find((x) => x.id === id);
    commit({ ...state, assets: state.assets.filter((x) => x.id !== id), activity: log(state, { kind: 'delete', module: 'asset', refId: id, label: `${a?.name ?? 'Aset'} dihapus` }) });
  },
  addCategory(c: Omit<Category, 'id' | 'isDefault'>) {
    const cat: Category = { ...c, id: `c-${uid()}`, isDefault: false };
    commit({ ...state, categories: [...state.categories, cat] });
    return cat.id;
  },
  deleteCategory(id: string) {
    if (state.assets.some((a) => a.categoryId === id)) return false;
    commit({ ...state, categories: state.categories.filter((c) => c.id !== id || c.isDefault) });
    return true;
  },

  // ---- Target ----
  saveGoal(g: Omit<Goal, 'id' | 'createdAt'> & { id?: string }) {
    const exists = g.id && state.goals.some((x) => x.id === g.id);
    const goal: Goal = exists ? { ...(state.goals.find((x) => x.id === g.id) as Goal), ...g, id: g.id as string } : { ...g, id: uid(), createdAt: now() };
    commit({ ...state, goals: exists ? state.goals.map((x) => (x.id === goal.id ? goal : x)) : [...state.goals, goal], activity: log(state, { kind: 'goal', module: 'goal', refId: goal.id, label: `Target "${goal.name}" ${exists ? 'diperbarui' : 'dibuat'}` }) });
  },
  deleteGoal(id: string) {
    const g = state.goals.find((x) => x.id === id);
    commit({ ...state, goals: state.goals.filter((x) => x.id !== id), activity: log(state, { kind: 'goal', module: 'goal', refId: id, label: `Target "${g?.name}" dihapus` }) });
  },

  // ---- Zakat & pengaturan ----
  setZakat(patch: Partial<State['zakat']>) { commit({ ...state, zakat: { ...state.zakat, ...patch } }); },
  setProfile(p: Partial<State['profile']>) { commit({ ...state, profile: { ...state.profile, ...p } }); },
  setPrefs(p: Partial<State['prefs']>) { commit({ ...state, prefs: { ...state.prefs, ...p } }); },
  setNotifications(p: Partial<State['notifications']>) { commit({ ...state, notifications: { ...state.notifications, ...p } }); },

  // ---- Data ----
  loadDemo() {
    const d = demoData();
    commit({ ...state, goldTx: [...state.goldTx.filter((t) => !t.demo), ...d.goldTx], assets: [...state.assets.filter((a) => !a.demo), ...d.assets], prices: [...state.prices.filter((p) => p.mode !== 'demo'), ...d.prices], activity: log(state, { kind: 'add', module: 'system', label: 'Data DEMO dimuat' }) });
  },
  clearDemo() {
    commit({ ...state, goldTx: state.goldTx.filter((t) => !t.demo), assets: state.assets.filter((a) => !a.demo), prices: state.prices.filter((p) => p.mode !== 'demo'), activity: log(state, { kind: 'delete', module: 'system', label: 'Data DEMO dihapus' }) });
  },
  importAll(json: string) {
    const parsed = JSON.parse(json) as State;
    if (parsed.version !== 1 || !Array.isArray(parsed.assets) || !Array.isArray(parsed.goldTx)) throw new Error('Format file tidak sesuai ekspor WEALTH ROOM');
    commit({ ...initialState(), ...parsed });
  },
  resetAll() { commit(initialState()); },

  /** Dipanggil setelah data berubah: catat snapshot harian & pengingat zakat bulanan. */
  housekeeping() {
    const asOf = new Date();
    let next = state;
    const hasDemo = next.assets.some((a) => a.demo) || next.goldTx.some((t) => t.demo);
    if (!hasDemo && (next.assets.length || next.goldTx.length)) {
      const s = wealthSummary(next, asOf);
      const today = todayISO();
      const prev = next.snapshots.find((x) => x.date === today);
      if (!prev || prev.totalValue !== s.totalValue || prev.purchaseValue !== s.valuedPurchase) {
        next = { ...next, snapshots: upsertSnapshot(next.snapshots, { date: today, totalValue: s.totalValue, purchaseValue: s.valuedPurchase }) };
      }
    }
    const month = todayISO().slice(0, 7);
    if (next.zakat.monthlyReminder && next.zakat.lastReminder !== month) {
      const z = zakatSummary(next.goldTx, next.prices, next.zakat, asOf);
      if (z.reached) {
        const msg = z.status === 'haul-complete' ? 'Haul terpenuhi — tinjau estimasi zakat emas' : z.status === 'haul-running' ? `Nisab tercapai, haul tersisa ${z.haulRemaining} hari` : 'Nisab tercapai — tentukan tanggal mulai haul';
        next = { ...next, zakat: { ...next.zakat, lastReminder: month }, zakatReminders: [{ id: uid(), at: now(), status: msg }, ...next.zakatReminders].slice(0, 60) };
        next = { ...next, activity: log(next, { kind: 'zakat', module: 'zakat', label: msg }) };
        notifyBrowser('WEALTH ROOM — Pengingat zakat', msg);
      }
    }
    if (next !== state) commit(next);
  },
};
