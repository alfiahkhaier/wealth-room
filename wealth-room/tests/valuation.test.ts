import { test } from 'node:test';
import assert from 'node:assert/strict';
import { depreciatePerUnit, valueAsset, goldPortfolio, wealthSummary, checkPriceAlert, elapsedYears, goalProgress } from '../src/lib/valuation';
import { zakatSummary } from '../src/lib/zakat';
import type { Asset, GoldTx, PriceQuote } from '../src/lib/types';
import { DEFAULT_CATEGORIES } from '../src/lib/categories';

const asOf = new Date('2026-12-11T10:00:00Z');
const base: Asset = {
  id: 'a1', name: 'Laptop', categoryId: 'electronics', subType: 'Laptop', brand: '', purchaseDate: '2024-12-11',
  purchasePrice: 10_000_000, quantity: 2, valuationMode: 'depreciation', method: 'straight', ratePct: 20,
  usefulLifeYears: null, salvageValue: 0, marketHistory: [], notes: '', createdAt: '', updatedAt: '',
};
const near = (a: number, b: number, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);

test('elapsed years: pecahan tahun konsisten, tidak negatif', () => {
  near(elapsedYears('2024-12-11', asOf), 730 / 365.25, 1e-9);
  assert.equal(elapsedYears('2030-01-01', asOf), 0);
});

test('garis lurus: P − P×r×t, per unit dan total', () => {
  const t = 730 / 365.25;
  const d = depreciatePerUnit(base, asOf);
  near(d.valuePerUnit, 10_000_000 * (1 - 0.2 * t));
  const v = valueAsset(base, asOf);
  near(v.total, d.valuePerUnit * 2);
  near(v.purchaseTotal, 20_000_000);
  near(v.accumulated, 20_000_000 - v.total);
});

test('saldo menurun: P × (1−r)^t', () => {
  const t = 730 / 365.25;
  near(depreciatePerUnit({ ...base, method: 'declining' }, asOf).valuePerUnit, 10_000_000 * Math.pow(0.8, t));
});

test('nilai tidak pernah di bawah nol / nilai sisa', () => {
  const old = { ...base, purchaseDate: '2010-01-01', ratePct: 50 };
  assert.equal(depreciatePerUnit(old, asOf).valuePerUnit, 0);
  assert.equal(depreciatePerUnit({ ...old, salvageValue: 1_000_000 }, asOf).valuePerUnit, 1_000_000);
});

test('useful life habis → nilai sisa', () => {
  const d = depreciatePerUnit({ ...base, ratePct: 5, usefulLifeYears: 1, salvageValue: 500_000 }, asOf);
  assert.equal(d.valuePerUnit, 500_000);
  assert.ok(d.lifeEnded);
});

test('nilai pasar manual memakai entri terakhir dan tanggalnya', () => {
  const v = valueAsset({ ...base, valuationMode: 'market', marketHistory: [{ value: 9e6, date: '2025-01-01', note: '' }, { value: 12e6, date: '2026-06-01', note: '' }] }, asOf);
  assert.equal(v.total, 24e6);
  assert.equal(v.basisDate, '2026-06-01');
  assert.equal(v.mode, 'market');
});

const tx = (o: Partial<GoldTx>): GoldTx => ({ id: Math.random().toString(), product: 'antam', form: 'batangan', brand: '', date: '2025-01-01', weightGram: 10, karat: 24, pricePerGram: 1_000_000, notes: '', createdAt: '', updatedAt: '', ...o });
const q = (o: Partial<PriceQuote>): PriceQuote => ({ id: Math.random().toString(), product: 'antam', sell: 1_300_000, buyback: 1_200_000, source: 't', mode: 'manual', fetchedAt: '2026-12-11T01:00:00Z', ...o });

test('emas: berat × buyback produk yang sama, produk tanpa harga tidak dinilai', () => {
  const p = goldPortfolio([tx({}), tx({ product: 'ubs', weightGram: 5 })], [q({})]);
  assert.equal(p.weight, 15);
  assert.equal(p.value, 12_000_000);
  assert.equal(p.purchase, 15_000_000);
  assert.equal(p.valuedPurchase, 10_000_000);
  assert.equal(p.pl, 2_000_000);
  assert.equal(p.unvaluedCount, 1);
});

test('total kekayaan = emas + aset tambahan, tanpa duplikasi', () => {
  const s = wealthSummary({ goldTx: [tx({})], prices: [q({})], assets: [{ ...base, valuationMode: 'market', marketHistory: [{ value: 8e6, date: '2026-01-01', note: '' }] }], categories: DEFAULT_CATEGORIES }, asOf);
  assert.equal(s.totalValue, 12e6 + 16e6);
  assert.equal(s.totalPurchase, 10e6 + 20e6);
  assert.equal(s.pl, 28e6 - 30e6);
  assert.equal(s.unitCount, 3);
  assert.equal(s.allocation.reduce((a, b) => a + b.value, 0), s.totalValue);
});

test('price alert: bandingkan dengan hari sebelumnya, cegah duplikat', () => {
  const prices = [q({ sell: 1_000_000, fetchedAt: '2026-12-10T05:00:00Z' }), q({ sell: 1_060_000, fetchedAt: '2026-12-11T05:00:00Z' })];
  const r = checkPriceAlert(prices, 'antam', 5, []);
  assert.ok(r && r.triggered);
  near(r!.changePct, 6, 1e-9);
  assert.equal(checkPriceAlert(prices, 'antam', 5, [r!.key])!.triggered, false);
  assert.equal(checkPriceAlert(prices, 'antam', 10, [])!.triggered, false);
  assert.equal(checkPriceAlert(prices, 'ubs', 5, []), null);
});

test('zakat: membedakan nisab dan haul', () => {
  const z = { includeJewelry: false, method: 'pure' as const, haulStart: null, monthlyReminder: true, lastReminder: null };
  assert.equal(zakatSummary([tx({ weightGram: 50 })], [q({})], z, asOf).status, 'below');
  assert.equal(zakatSummary([tx({ weightGram: 90 })], [q({})], z, asOf).status, 'haul-unset');
  assert.equal(zakatSummary([tx({ weightGram: 90 })], [q({})], { ...z, haulStart: '2026-06-01' }, asOf).status, 'haul-running');
  const done = zakatSummary([tx({ weightGram: 90 })], [q({})], { ...z, haulStart: '2025-11-01' }, asOf);
  assert.equal(done.status, 'haul-complete');
  assert.equal(done.estimate, 90 * 1_200_000 * 0.025);
  assert.equal(zakatSummary([tx({ weightGram: 100, form: 'perhiasan' })], [q({})], z, asOf).grams, 0);
  assert.equal(zakatSummary([tx({ weightGram: 96, karat: 18 })], [q({})], z, asOf).grams, 72);
});

test('target: simulasi bila belum ada alokasi', () => {
  const g = goalProgress({ targetAmount: 30e6, allocatedAmount: 0, targetMonth: 12, targetYear: 2027 }, 15e6, asOf);
  assert.ok(g.simulated);
  assert.equal(g.pctDone, 50);
  assert.equal(g.monthsLeft, 12);
});
