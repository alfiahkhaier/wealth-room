import type { Category, GoldProduct } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'electronics', name: 'Elektronik', illustration: 'laptop', subTypes: ['Laptop', 'Smartphone', 'Tablet', 'Kamera', 'Elektronik lain'], isDefault: true },
  { id: 'vehicles', name: 'Kendaraan', illustration: 'car', subTypes: ['Mobil', 'Motor', 'Kendaraan lain'], isDefault: true },
  { id: 'property', name: 'Properti', illustration: 'house', subTypes: ['Rumah', 'Apartemen', 'Tanah', 'Properti lain'], isDefault: true },
  { id: 'fashion', name: 'Fashion & Luxury', illustration: 'handbag', subTypes: ['Tas', 'Jam tangan', 'Sepatu', 'Koleksi'], isDefault: true },
  { id: 'household', name: 'Furnitur & Rumah Tangga', illustration: 'furniture', subTypes: ['Furnitur', 'Peralatan rumah', 'Rumah tangga lain'], isDefault: true },
  { id: 'metals', name: 'Logam Mulia Lain', illustration: 'silver', subTypes: ['Perak', 'Logam mulia lain'], isDefault: true },
  { id: 'other', name: 'Aset Lainnya', illustration: 'other', subTypes: ['Lainnya'], isDefault: true },
];

/** Ilustrasi spesifik per sub-jenis, agar laptop ≠ smartphone, mobil ≠ motor, dst. */
export const SUBTYPE_ILLUSTRATION: Record<string, Category['illustration']> = {
  Laptop: 'laptop', Smartphone: 'smartphone', Tablet: 'smartphone', Kamera: 'camera',
  Mobil: 'car', Motor: 'motorcycle', Rumah: 'house', Apartemen: 'house', Tanah: 'land',
  Tas: 'handbag', 'Jam tangan': 'watch', Furnitur: 'furniture', Perak: 'silver',
};

/** Saran asumsi penyusutan per kategori — hanya default, pengguna bebas mengubah. */
export const CATEGORY_DEFAULTS: Record<string, { mode: 'depreciation' | 'market'; method: 'straight' | 'declining'; rate: number }> = {
  electronics: { mode: 'depreciation', method: 'declining', rate: 25 },
  vehicles: { mode: 'depreciation', method: 'declining', rate: 15 },
  property: { mode: 'market', method: 'straight', rate: 0 },
  fashion: { mode: 'depreciation', method: 'straight', rate: 10 },
  household: { mode: 'depreciation', method: 'straight', rate: 12.5 },
  metals: { mode: 'market', method: 'straight', rate: 0 },
  other: { mode: 'depreciation', method: 'straight', rate: 10 },
};

export const GOLD_PRODUCTS: { id: GoldProduct; name: string }[] = [
  { id: 'antam', name: 'Antam' }, { id: 'ubs', name: 'UBS' }, { id: 'pegadaian', name: 'Pegadaian' }, { id: 'lainnya', name: 'Lainnya' },
];
export const productName = (p: GoldProduct) => GOLD_PRODUCTS.find((x) => x.id === p)?.name ?? p;

export const assetIllustration = (subType: string, cat?: { illustration: string }) => SUBTYPE_ILLUSTRATION[subType] ?? cat?.illustration ?? 'other';
export const CHART_COLORS = ['#142C2B', '#D5AF62', '#5F8C7E', '#A9BBA6', '#C79B45', '#3E5E56', '#E3D3A8', '#8E9A93'];
