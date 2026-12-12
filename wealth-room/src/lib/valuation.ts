/**
 * WEALTH ROOM — Central Asset Valuation Engine.
 * Satu-satunya tempat perhitungan nilai. Semua halaman (dashboard, emas, aset, zakat, target)
 * membaca angka dari fungsi di sini, sehingga tidak ada metode ganda atau aset terhitung dua kali.
 * Semua fungsi murni dan menerima `asOf` agar dapat diuji.
 */
import type { Asset, Category, GoldProduct, GoldTx, PriceQuote, Snapshot } from './types';

export const DAYS_PER_YEAR = 365.25;
const DAY_MS = 86_400_000;

const parseDay = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime();
const dayOf = (d: Date) => parseDay(d.toISOString());

/** Pecahan tahun sejak tanggal beli (konsisten: hari / 365,25). Tidak pernah negatif. */
export function elapsedYears(fromISO: string, asOf: Date): number {
  return Math.max(0, (dayOf(asOf) - parseDay(fromISO)) / DAY_MS / DAYS_PER_YEAR);
}

export interface DepResult { valuePerUnit: number; accumulatedPerUnit: number; years: number; lifeEnded: boolean }

/** Nilai buku per unit berdasarkan metode penyusutan. */
export function depreciatePerUnit(
  a: Pick<Asset, 'purchasePrice' | 'purchaseDate' | 'method' | 'ratePct' | 'usefulLifeYears' | 'salvageValue'>,
  asOf: Date,
): DepResult {
  const P = Math.max(0, a.purchasePrice);
  const r = Math.min(Math.max(0, a.ratePct), 100) / 100;
  const floor = Math.min(Math.max(0, a.salvageValue || 0), P);
  const t = elapsedYears(a.purchaseDate, asOf);
  const lifeEnded = !!a.usefulLifeYears && a.usefulLifeYears > 0 && t >= a.usefulLifeYears;
  let v = a.method === 'straight' ? P - P * r * t : P * Math.pow(1 - r, t);
  if (lifeEnded) v = floor;
  v = Math.max(v, floor, 0);
  return { valuePerUnit: v, accumulatedPerUnit: P - v, years: t, lifeEnded };
}

export interface AssetValuation {
  mode: 'depreciation' | 'market';
  known: boolean;
  perUnit: number;
  total: number;
  purchaseTotal: number;
  change: number;
  changePct: number;
  accumulated: number; // total penyusutan (untuk mode depresiasi)
  basisDate: string | null; // tanggal nilai pasar terakhir
  label: string;
}

export function valueAsset(a: Asset, asOf: Date): AssetValuation {
  const qty = Math.max(0, a.quantity);
  const purchaseTotal = a.purchasePrice * qty;
  if (a.valuationMode === 'market') {
    const last = a.marketHistory[a.marketHistory.length - 1];
    const perUnit = last ? Math.max(0, last.value) : a.purchasePrice;
    const total = perUnit * qty;
    return {
      mode: 'market', known: !!last, perUnit, total, purchaseTotal,
      change: total - purchaseTotal, changePct: purchaseTotal ? ((total - purchaseTotal) / purchaseTotal) * 100 : 0,
      accumulated: 0, basisDate: last?.date ?? null,
      label: last ? 'Nilai pasar (input manual)' : 'Nilai pasar belum diisi — memakai harga beli',
    };
  }
  const d = depreciatePerUnit(a, asOf);
  const total = d.valuePerUnit * qty;
  return {
    mode: 'depreciation', known: true, perUnit: d.valuePerUnit, total, purchaseTotal,
    change: total - purchaseTotal, changePct: purchaseTotal ? ((total - purchaseTotal) / purchaseTotal) * 100 : 0,
    accumulated: d.accumulatedPerUnit * qty, basisDate: null,
    label: a.method === 'straight' ? 'Nilai buku (garis lurus)' : 'Nilai buku (saldo menurun)',
  };
}

/** Kurva nilai per tahun sejak pembelian — hasil hitung rumus, bukan riwayat pasar. */
export function valuationSchedule(a: Asset, asOf: Date): { date: string; value: number }[] {
  const qty = a.quantity;
  if (a.valuationMode === 'market') {
    return [{ date: a.purchaseDate, value: a.purchasePrice * qty }, ...a.marketHistory.map((m) => ({ date: m.date, value: m.value * qty }))];
  }
  const t = elapsedYears(a.purchaseDate, asOf);
  const start = new Date(parseDay(a.purchaseDate));
  const pts: { date: string; value: number }[] = [];
  for (let y = 0; y <= Math.floor(t); y++) {
    const d = new Date(start);
    d.setUTCFullYear(start.getUTCFullYear() + y);
    pts.push({ date: d.toISOString().slice(0, 10), value: depreciatePerUnit(a, d).valuePerUnit * qty });
  }
  const today = asOf.toISOString().slice(0, 10);
  if (pts[pts.length - 1]?.date !== today) pts.push({ date: today, value: depreciatePerUnit(a, asOf).valuePerUnit * qty });
  return pts;
}

// ---------------- Emas ----------------

export function latestQuote(prices: PriceQuote[], product: GoldProduct): PriceQuote | null {
  let best: PriceQuote | null = null;
  for (const q of prices) if (q.product === product && (!best || q.fetchedAt > best.fetchedAt)) best = q;
  return best;
}

export interface GoldTxValuation { purchase: number; value: number | null; change: number | null; changePct: number | null; quote: PriceQuote | null }

/** Gold Current Value = Weight × Buyback produk yang sama. Harga produk berbeda tidak dicampur. */
export function valueGoldTx(tx: GoldTx, prices: PriceQuote[]): GoldTxValuation {
  const purchase = tx.weightGram * tx.pricePerGram;
  const quote = latestQuote(prices, tx.product);
  if (!quote) return { purchase, value: null, change: null, changePct: null, quote: null };
  const value = tx.weightGram * quote.buyback;
  return { purchase, value, change: value - purchase, changePct: purchase ? ((value - purchase) / purchase) * 100 : 0, quote };
}

export interface GoldPortfolio {
  weight: number; purchase: number; value: number; valuedPurchase: number;
  pl: number; plPct: number; unvaluedCount: number; count: number;
}

export function goldPortfolio(txs: GoldTx[], prices: PriceQuote[]): GoldPortfolio {
  let weight = 0, purchase = 0, value = 0, valuedPurchase = 0, unvaluedCount = 0;
  for (const tx of txs) {
    const v = valueGoldTx(tx, prices);
    weight += tx.weightGram;
    purchase += v.purchase;
    if (v.value === null) unvaluedCount++;
    else { value += v.value; valuedPurchase += v.purchase; }
  }
  const pl = value - valuedPurchase;
  return { weight, purchase, value, valuedPurchase, pl, plPct: valuedPurchase ? (pl / valuedPurchase) * 100 : 0, unvaluedCount, count: txs.length };
}

// ---------------- Ringkasan kekayaan ----------------

export interface AllocationSlice { key: string; name: string; value: number; purchase: number; illustration: string; units: number }

export interface WealthSummary {
  totalValue: number; totalPurchase: number; valuedPurchase: number; pl: number; plPct: number;
  unitCount: number; unvalued: number; gold: GoldPortfolio; assetsValue: number; allocation: AllocationSlice[];
}

export function wealthSummary(input: { goldTx: GoldTx[]; prices: PriceQuote[]; assets: Asset[]; categories: Category[] }, asOf: Date): WealthSummary {
  const gold = goldPortfolio(input.goldTx, input.prices);
  const slices = new Map<string, AllocationSlice>();
  if (gold.count) slices.set('gold', { key: 'gold', name: 'Emas', value: gold.value, purchase: gold.purchase, illustration: 'goldbar', units: gold.count });
  let assetsValue = 0, assetsPurchase = 0, assetsValuedPurchase = 0, units = 0, unvalued = gold.unvaluedCount;
  for (const a of input.assets) {
    const v = valueAsset(a, asOf);
    assetsPurchase += v.purchaseTotal;
    units += a.quantity;
    if (!v.known) { unvalued++; continue; }
    assetsValue += v.total;
    assetsValuedPurchase += v.purchaseTotal;
    const cat = input.categories.find((c) => c.id === a.categoryId);
    const key = cat?.id ?? 'other';
    const s = slices.get(key) ?? { key, name: cat?.name ?? 'Aset Lainnya', value: 0, purchase: 0, illustration: cat?.illustration ?? 'other', units: 0 };
    s.value += v.total; s.purchase += v.purchaseTotal; s.units += a.quantity;
    slices.set(key, s);
  }
  const totalValue = gold.value + assetsValue;
  const valuedPurchase = gold.valuedPurchase + assetsValuedPurchase;
  const pl = totalValue - valuedPurchase;
  return {
    totalValue, totalPurchase: gold.purchase + assetsPurchase, valuedPurchase, pl,
    plPct: valuedPurchase ? (pl / valuedPurchase) * 100 : 0,
    unitCount: gold.count + units, unvalued, gold, assetsValue,
    allocation: [...slices.values()].sort((a, b) => b.value - a.value),
  };
}

/** Simpan satu snapshot per hari (menimpa snapshot hari yang sama). Riwayat nyata, bukan rekayasa. */
export function upsertSnapshot(list: Snapshot[], snap: Snapshot): Snapshot[] {
  const rest = list.filter((s) => s.date !== snap.date);
  return [...rest, snap].sort((a, b) => a.date.localeCompare(b.date));
}

// ---------------- Price alert ----------------

/** Bandingkan harga jual terbaru produk dengan harga terakhir HARI SEBELUMNYA untuk produk yang sama. */
export function checkPriceAlert(prices: PriceQuote[], product: GoldProduct, thresholdPct: number, seenKeys: string[]) {
  const own = prices.filter((p) => p.product === product).sort((a, b) => a.fetchedAt.localeCompare(b.fetchedAt));
  const latest = own[own.length - 1];
  if (!latest) return null;
  const day = latest.fetchedAt.slice(0, 10);
  const ref = [...own].reverse().find((p) => p.fetchedAt.slice(0, 10) < day);
  if (!ref || ref.sell <= 0) return null;
  const changePct = ((latest.sell - ref.sell) / ref.sell) * 100;
  const key = `${product}:${day}:${thresholdPct}`;
  return { changePct, ref, latest, key, triggered: changePct >= thresholdPct && !seenKeys.includes(key) };
}

// ---------------- Target tabungan ----------------

export function goalProgress(g: { targetAmount: number; allocatedAmount: number; targetMonth: number; targetYear: number }, totalWealth: number, asOf: Date) {
  const simulated = g.allocatedAmount <= 0;
  const current = simulated ? totalWealth : g.allocatedAmount;
  const pctDone = g.targetAmount > 0 ? Math.min(100, (current / g.targetAmount) * 100) : 0;
  const remaining = Math.max(0, g.targetAmount - current);
  const monthsLeft = (g.targetYear - asOf.getUTCFullYear()) * 12 + (g.targetMonth - (asOf.getUTCMonth() + 1));
  return { simulated, current, pctDone, remaining, monthsLeft, perMonth: monthsLeft > 0 ? remaining / monthsLeft : remaining };
}
