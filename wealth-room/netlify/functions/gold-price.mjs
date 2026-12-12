// Adapter harga emas. API key hanya dibaca di server (environment variable Netlify).
// Tidak melakukan scraping. Hubungkan ke penyedia data yang mengizinkan pemakaian programatik.
const PRODUCTS = ['antam', 'ubs', 'pegadaian', 'lainnya'];
const pick = (o, keys) => { for (const k of keys) { const v = Number(o?.[k]); if (Number.isFinite(v) && v > 0) return v; } return null; };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=300' } });

export default async (req) => {
  const product = new URL(req.url).searchParams.get('product') ?? 'antam';
  if (!PRODUCTS.includes(product)) return json(400, { message: 'Produk tidak dikenal' });
  const urlTpl = process.env.GOLD_PRICE_API_URL;
  if (!urlTpl) return json(501, { configured: false, message: 'API harga emas belum dikonfigurasi. Isi GOLD_PRICE_API_URL di Netlify, atau masukkan harga secara manual.' });
  try {
    const headers = { accept: 'application/json' };
    if (process.env.GOLD_PRICE_API_KEY) headers.authorization = `Bearer ${process.env.GOLD_PRICE_API_KEY}`;
    const res = await fetch(urlTpl.replace('{product}', product), { headers, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return json(502, { message: `Penyedia harga merespons HTTP ${res.status}` });
    const raw = await res.json();
    const d = raw?.data ?? raw;
    const sell = pick(d, ['sell', 'sell_price', 'harga_jual', 'price_sell', 'jual']);
    const buyback = pick(d, ['buyback', 'buy_back', 'buyback_price', 'harga_buyback', 'price_buy']);
    if (!sell || !buyback) return json(502, { message: 'Format respons penyedia tidak dikenali (butuh field sell & buyback per gram).' });
    const updatedAt = d.updated_at ?? d.updatedAt ?? d.timestamp ?? new Date().toISOString();
    return json(200, { product, sell, buyback, source: process.env.GOLD_PRICE_SOURCE_NAME ?? new URL(urlTpl).hostname, updatedAt });
  } catch (e) {
    return json(502, { message: `Gagal menghubungi penyedia harga: ${e.message}` });
  }
};
