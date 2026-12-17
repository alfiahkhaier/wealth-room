// Mencari harga Antam hari ini dari judul berita (Google News RSS). Hasil bersifat perkiraan: selalu dikonfirmasi pengguna.
import { parseRss, pickPrices } from './lib/parse-news.mjs';

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const QUERIES = ['harga emas antam hari ini', 'harga buyback emas antam hari ini'];

export default async (req) => {
  const url = new URL(req.url);
  if ((url.searchParams.get('product') ?? 'antam') !== 'antam') return json(400, { message: 'Pencarian berita hanya untuk produk Antam.' });
  const last = Number(url.searchParams.get('last')) || null;
  try {
    const results = await Promise.all(QUERIES.map(async (q) => {
      const res = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:2d')}&hl=id&gl=ID&ceid=ID:id`, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; WealthRoom/1.0)' }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`Google News HTTP ${res.status}`);
      return parseRss(await res.text());
    }));
    const seen = new Set();
    const items = results.flat().filter((i) => (seen.has(i.link) ? false : seen.add(i.link)));
    const { sell, buyback, evidence } = pickPrices(items, { last });
    if (!sell && !buyback) return json(200, { found: false, scanned: items.length, message: `Dari ${items.length} berita terbaru, tidak ada judul yang memuat harga per gram. Isi manual.` });
    return json(200, { found: true, sell, buyback, scanned: items.length, evidence: evidence.slice(0, 8) });
  } catch (e) {
    return json(502, { message: `Gagal mengambil berita: ${e.message}` });
  }
};
