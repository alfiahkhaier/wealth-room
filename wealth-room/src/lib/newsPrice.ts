export interface NewsEvidence { kind: 'sell' | 'buyback'; value: number; title: string; source: string; link: string; pubDate: string }
export type NewsResult =
  | { ok: true; sell: number | null; buyback: number | null; evidence: NewsEvidence[]; scanned: number }
  | { ok: false; message: string };

/** Meminta server mencari harga Antam hari ini dari judul berita. Hasil harus dikonfirmasi pengguna. */
export async function fetchNewsPrice(lastSell: number | null): Promise<NewsResult> {
  try {
    const res = await fetch(`/.netlify/functions/news-price?product=antam${lastSell ? `&last=${Math.round(lastSell)}` : ''}`);
    if (!(res.headers.get('content-type') ?? '').includes('application/json')) return { ok: false, message: 'Fitur cari berita hanya berjalan di situs yang sudah di-deploy ke Netlify (bukan di preview).' };
    const b = await res.json();
    if (!res.ok) return { ok: false, message: b.message ?? `Gagal mencari berita (HTTP ${res.status}).` };
    if (!b.found) return { ok: false, message: b.message ?? 'Harga tidak ditemukan di berita.' };
    return { ok: true, sell: b.sell, buyback: b.buyback, evidence: b.evidence ?? [], scanned: b.scanned ?? 0 };
  } catch {
    return { ok: false, message: 'Tidak dapat terhubung ke server. Periksa koneksi internet.' };
  }
}
