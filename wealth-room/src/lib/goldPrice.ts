import type { GoldProduct } from './types';

export type GoldFetchResult =
  | { ok: true; sell: number; buyback: number; source: string; fetchedAt: string }
  | { ok: false; reason: 'not-configured' | 'error'; message: string };

/** Mengambil harga lewat Netlify Function (API key tetap di server). */
export async function fetchGoldPrice(product: GoldProduct, signal?: AbortSignal): Promise<GoldFetchResult> {
  try {
    const res = await fetch(`/.netlify/functions/gold-price?product=${product}`, { signal });
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.includes('application/json')) return { ok: false, reason: 'not-configured', message: 'Fungsi harga tidak tersedia di lingkungan ini (jalankan lewat Netlify atau `netlify dev`).' };
    const body = await res.json();
    if (res.status === 501) return { ok: false, reason: 'not-configured', message: body.message ?? 'API harga emas belum dikonfigurasi.' };
    if (!res.ok) return { ok: false, reason: 'error', message: body.message ?? `Gagal mengambil harga (HTTP ${res.status}).` };
    if (!(body.sell > 0) || !(body.buyback > 0)) return { ok: false, reason: 'error', message: 'Respons penyedia tidak berisi harga yang valid.' };
    return { ok: true, sell: body.sell, buyback: body.buyback, source: body.source, fetchedAt: body.updatedAt ?? new Date().toISOString() };
  } catch (e) {
    if ((e as Error).name === 'AbortError') return { ok: false, reason: 'error', message: 'Dibatalkan' };
    return { ok: false, reason: 'error', message: 'Tidak dapat terhubung ke server harga. Periksa koneksi internet.' };
  }
}

/** Data dianggap stale bila lebih dari 24 jam. */
export const isStale = (iso: string) => Date.now() - new Date(iso).getTime() > 24 * 3600 * 1000;
