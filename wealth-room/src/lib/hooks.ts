import { useMemo } from 'react';
import { useStore } from './store';
import { wealthSummary, valueAsset, valueGoldTx } from './valuation';

/** Ringkasan kekayaan dari valuation engine — satu sumber angka untuk seluruh halaman. */
export function useWealth() {
  const goldTx = useStore((s) => s.goldTx);
  const prices = useStore((s) => s.prices);
  const assets = useStore((s) => s.assets);
  const categories = useStore((s) => s.categories);
  return useMemo(() => wealthSummary({ goldTx, prices, assets, categories }, new Date()), [goldTx, prices, assets, categories]);
}

export function useAssetRows() {
  const assets = useStore((s) => s.assets);
  const categories = useStore((s) => s.categories);
  return useMemo(() => {
    const now = new Date();
    return assets.map((a) => {
      const cat = categories.find((c) => c.id === a.categoryId);
      return { asset: a, cat, val: valueAsset(a, now) };
    });
  }, [assets, categories]);
}

export function useGoldRows() {
  const goldTx = useStore((s) => s.goldTx);
  const prices = useStore((s) => s.prices);
  return useMemo(() => goldTx.map((tx) => ({ tx, val: valueGoldTx(tx, prices) })).sort((a, b) => b.tx.date.localeCompare(a.tx.date)), [goldTx, prices]);
}
