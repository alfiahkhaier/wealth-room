import { test } from 'node:test';
import assert from 'node:assert/strict';
// @ts-ignore file .mjs polos
import { classify, extractPrice, parseRss, pickPrices } from '../netlify/functions/lib/parse-news.mjs';

const R = { min: 300_000, max: 50_000_000 };
const now = Date.parse('2026-12-17T04:00:00Z');
const hrs = (h: number) => new Date(now - h * 3600e3).toISOString();

test('ambil harga setelah "jadi", abaikan selisih dan rekor', () => {
  assert.equal(extractPrice('Harga Emas Antam Hari Ini Naik Rp8.000 Jadi Rp2.458.000 per Gram', R), 2_458_000);
  assert.equal(extractPrice('Buyback Antam turun ke Rp2.186.000, jauh dari rekor Rp2.989.000', R), 2_186_000);
  assert.equal(extractPrice('Harga Buyback Emas Antam Naik Hari Ini Jumat (10/7)', R), null);
});
test('klasifikasi: buyback vs jual, dan buang produk lain', () => {
  assert.equal(classify('Harga Buyback Emas Antam Rp2.186.000'), 'buyback');
  assert.equal(classify('Harga Emas Antam Hari Ini Rp2.458.000'), 'sell');
  assert.equal(classify('Harga Emas Antam di Pegadaian Rp2.416.000'), null);
  assert.equal(classify('Harga emas dunia spot naik'), null);
});
test('pilih nilai terbanyak, abaikan berita lama, hormati rentang wajar', () => {
  const items = [
    { title: 'Emas Antam Hari Ini Jadi Rp2.458.000/gram', pubDate: hrs(1), source: 'A', link: '1' },
    { title: 'Harga Emas Antam Hari Ini Rp2.458.000 per gram', pubDate: hrs(2), source: 'B', link: '2' },
    { title: 'Harga Emas Antam Rp2.440.000 per gram', pubDate: hrs(3), source: 'C', link: '3' },
    { title: 'Harga Buyback Emas Antam Turun Jadi Rp2.186.000', pubDate: hrs(1), source: 'A', link: '4' },
    { title: 'Harga Emas Antam Rp2.000.000', pubDate: hrs(80), source: 'Lama', link: '5' },
  ];
  const r = pickPrices(items, { now });
  assert.equal(r.sell, 2_458_000);
  assert.equal(r.buyback, 2_186_000);
  assert.equal(pickPrices(items, { now, last: 1_000_000 }).sell, null); // di luar ±20% dari harga terakhir
});
test('parse RSS Google News', () => {
  const xml = `<rss><channel><item><title>Harga Emas Antam Jadi Rp2.458.000 - Kompas.com</title><link>https://x/1</link><pubDate>Thu, 17 Dec 2026 02:00:00 GMT</pubDate><source url="https://kompas.com">Kompas.com</source></item></channel></rss>`;
  const [it] = parseRss(xml);
  assert.equal(it.title, 'Harga Emas Antam Jadi Rp2.458.000');
  assert.equal(it.source, 'Kompas.com');
  assert.equal(it.pubDate, '2026-12-17T02:00:00.000Z');
});
