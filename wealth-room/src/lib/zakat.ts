import type { GoldTx, PriceQuote, State } from './types';
import { valueGoldTx } from './valuation';

export const NISAB_GRAM = 85;
export const ZAKAT_RATE = 0.025;
export const HAUL_DAYS = 354; // ±1 tahun Hijriah

export type ZakatStatus = 'below' | 'haul-unset' | 'haul-running' | 'haul-complete';

export function zakatSummary(txs: GoldTx[], prices: PriceQuote[], s: State['zakat'], asOf: Date) {
  const counted = txs.filter((t) => s.includeJewelry || t.form !== 'perhiasan');
  const grams = counted.reduce((sum, t) => sum + (s.method === 'pure' ? (t.weightGram * t.karat) / 24 : t.weightGram), 0);
  let value = 0, missingPrice = false;
  for (const t of counted) {
    const v = valueGoldTx(t, prices);
    if (v.value === null) missingPrice = true;
    else value += s.method === 'pure' ? (v.value * t.karat) / 24 : v.value;
  }
  const reached = grams >= NISAB_GRAM;
  let status: ZakatStatus = 'below', haulDays = 0;
  if (reached) {
    if (!s.haulStart) status = 'haul-unset';
    else {
      haulDays = Math.floor((asOf.getTime() - new Date(`${s.haulStart}T00:00:00Z`).getTime()) / 86_400_000);
      status = haulDays >= HAUL_DAYS ? 'haul-complete' : 'haul-running';
    }
  }
  return {
    grams, progress: Math.min(100, (grams / NISAB_GRAM) * 100), reached, status, haulDays,
    haulRemaining: Math.max(0, HAUL_DAYS - haulDays), value, estimate: missingPrice ? null : value * ZAKAT_RATE, countedCount: counted.length,
  };
}
