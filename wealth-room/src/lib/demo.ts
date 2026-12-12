import type { Asset, GoldTx, PriceQuote } from './types';
import { uid } from './format';

/** Data contoh berlabel DEMO. Harga demo BUKAN harga pasar aktual. */
export function demoData(): { goldTx: GoldTx[]; assets: Asset[]; prices: PriceQuote[] } {
  const t = new Date().toISOString();
  const g = (date: string, w: number, p: number): GoldTx => ({ id: uid(), product: 'antam', form: 'batangan', brand: 'Antam', date, weightGram: w, karat: 24, pricePerGram: p, notes: 'DEMO', demo: true, createdAt: t, updatedAt: t });
  const a = (o: Partial<Asset> & Pick<Asset, 'name' | 'categoryId' | 'subType' | 'purchaseDate' | 'purchasePrice'>): Asset => ({
    id: uid(), brand: '', quantity: 1, valuationMode: 'depreciation', method: 'declining', ratePct: 20, usefulLifeYears: null, salvageValue: 0,
    marketHistory: [], notes: 'DEMO', demo: true, createdAt: t, updatedAt: t, ...o,
  });
  return {
    goldTx: [g('2024-03-12', 50, 1_150_000), g('2025-02-04', 25, 1_550_000)],
    prices: [{ id: uid(), product: 'antam', sell: 2_000_000, buyback: 1_850_000, source: 'DATA DEMO — bukan harga aktual', mode: 'demo', fetchedAt: t }],
    assets: [
      a({ name: 'MacBook Air', categoryId: 'electronics', subType: 'Laptop', brand: 'Apple M2', purchaseDate: '2024-06-10', purchasePrice: 15_000_000, ratePct: 25 }),
      a({ name: 'Smartphone', categoryId: 'electronics', subType: 'Smartphone', purchaseDate: '2025-01-15', purchasePrice: 8_000_000, ratePct: 30 }),
      a({ name: 'Toyota Avanza', categoryId: 'vehicles', subType: 'Mobil', purchaseDate: '2023-01-20', purchasePrice: 230_000_000, ratePct: 12 }),
      a({ name: 'Rumah Bekasi', categoryId: 'property', subType: 'Rumah', purchaseDate: '2020-05-01', purchasePrice: 450_000_000, valuationMode: 'market', ratePct: 0, marketHistory: [{ value: 520_000_000, date: '2026-10-01', note: 'DEMO — estimasi agen' }] }),
      a({ name: 'Tas kulit', categoryId: 'fashion', subType: 'Tas', purchaseDate: '2023-07-01', purchasePrice: 8_200_000, method: 'straight', ratePct: 10 }),
    ],
  };
}
