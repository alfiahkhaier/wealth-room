// Parser harga emas Antam dari judul berita (Google News RSS). Fungsi murni agar bisa diuji.
const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? decode(m[1]) : ''; };

export function parseRss(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const raw = m[1];
    const source = tag(raw, 'source');
    let title = tag(raw, 'title');
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));
    const date = new Date(tag(raw, 'pubDate'));
    return { title, link: tag(raw, 'link'), source, pubDate: isNaN(date) ? null : date.toISOString() };
  });
}

const NUM = /Rp\s?\.?\s?(\d{1,3}(?:\.\d{3})+)(?:\s?\/\s?(?:gr|gram))?/gi;
const NOT_ANTAM = /pegadaian|galeri\s?24|\bubs\b|perhiasan|emas dunia|spot|hartadinata|treasury|indogold|sepekan|prediksi/i;
const RECORD_BEFORE = /(rekor|tertinggi|terendah|ath|puncak|dari)\s*$/i;

export function classify(title) {
  if (NOT_ANTAM.test(title) || !/antam|logam mulia/i.test(title)) return null;
  return /buy\s?back/i.test(title) ? 'buyback' : 'sell';
}

/** Ambil angka harga per gram yang masuk akal dari satu judul. */
export function extractPrice(title, range) {
  const found = [];
  for (const m of title.matchAll(NUM)) {
    const value = Number(m[1].replace(/\./g, ''));
    if (value < range.min || value > range.max) continue; // buang selisih kecil & angka tak wajar
    if (RECORD_BEFORE.test(title.slice(Math.max(0, m.index - 14), m.index))) continue; // abaikan "rekor Rp..."
    const after = /(jadi|menjadi|ke|di level|dibanderol|sebesar|berada di)\s*$/i.test(title.slice(Math.max(0, m.index - 16), m.index));
    found.push({ value, after });
  }
  return (found.find((f) => f.after) ?? found[0])?.value ?? null;
}

/** Pilih nilai paling sering muncul di berita 36 jam terakhir; seri → yang terbaru. */
export function pickPrices(items, { now = Date.now(), last = null } = {}) {
  const range = last ? { min: last * 0.8, max: last * 1.2 } : { min: 300_000, max: 50_000_000 };
  const ev = [];
  for (const it of items) {
    if (!it.pubDate || now - new Date(it.pubDate).getTime() > 36 * 3600e3) continue;
    const kind = classify(it.title);
    if (!kind) continue;
    const r = kind === 'buyback' && last ? { min: range.min * 0.8, max: range.max } : range;
    const value = extractPrice(it.title, r);
    if (value) ev.push({ kind, value, title: it.title, source: it.source, link: it.link, pubDate: it.pubDate });
  }
  ev.sort((a, b) => b.pubDate.localeCompare(a.pubDate));
  const best = (kind) => {
    const list = ev.filter((e) => e.kind === kind);
    if (!list.length) return null;
    const counts = new Map();
    for (const e of list) counts.set(e.value, (counts.get(e.value) ?? 0) + 1);
    const top = Math.max(...counts.values());
    return list.find((e) => counts.get(e.value) === top).value;
  };
  return { sell: best('sell'), buyback: best('buyback'), evidence: ev };
}
