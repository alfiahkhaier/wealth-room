export type GoldProduct = 'antam' | 'ubs' | 'pegadaian' | 'lainnya';
export type GoldForm = 'batangan' | 'koin' | 'perhiasan';

export interface GoldTx {
  id: string;
  product: GoldProduct;
  form: GoldForm;
  brand: string;
  date: string; // YYYY-MM-DD
  weightGram: number;
  karat: number; // 24 = emas murni
  pricePerGram: number; // harga beli historis, tidak pernah diubah oleh valuasi
  notes: string;
  demo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PriceQuote {
  id: string;
  product: GoldProduct;
  sell: number;
  buyback: number;
  source: string;
  mode: 'api' | 'manual' | 'demo' | 'news';
  fetchedAt: string; // ISO
}

export type IllustrationKey =
  | 'goldbar' | 'goldcoin' | 'laptop' | 'smartphone' | 'camera' | 'car' | 'motorcycle'
  | 'house' | 'land' | 'handbag' | 'watch' | 'furniture' | 'silver' | 'other';

export interface Category {
  id: string;
  name: string;
  illustration: IllustrationKey;
  subTypes: string[];
  isDefault: boolean;
}

export type DepMethod = 'straight' | 'declining';
export type ValuationMode = 'depreciation' | 'market';

export interface MarketEntry { value: number; date: string; note: string }

export interface Asset {
  id: string;
  name: string;
  categoryId: string;
  subType: string;
  brand: string;
  purchaseDate: string;
  purchasePrice: number; // per unit, historis
  quantity: number;
  valuationMode: ValuationMode;
  method: DepMethod;
  ratePct: number; // per tahun
  usefulLifeYears: number | null;
  salvageValue: number; // per unit, batas nilai akhir
  marketHistory: MarketEntry[]; // nilai pasar per unit, terbaru di akhir
  notes: string;
  image?: string; // data URL opsional (foto milik pengguna)
  demo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  at: string;
  kind: 'add' | 'edit' | 'delete' | 'price' | 'goal' | 'alert' | 'zakat';
  module: 'gold' | 'asset' | 'goal' | 'alert' | 'zakat' | 'system';
  refId?: string;
  label: string;
}

export interface Snapshot { date: string; totalValue: number; purchaseValue: number }

export interface Goal {
  id: string;
  name: string;
  description: string;
  targetAmount: number;
  targetGoldGram: number | null;
  targetMonth: number; // 1-12
  targetYear: number;
  allocatedAmount: number; // dana/aset yang dialokasikan khusus ke target ini
  notes: string;
  createdAt: string;
}

export interface AlertHistory { id: string; at: string; product: GoldProduct; changePct: number; refPrice: number; newPrice: number; key: string }

export interface State {
  version: 1;
  profile: { name: string; email: string };
  prefs: { goldProduct: GoldProduct; dateFormat: 'dd MMM yyyy' | 'dd/MM/yyyy' };
  notifications: { inApp: boolean; browser: boolean };
  goldTx: GoldTx[];
  prices: PriceQuote[];
  categories: Category[];
  assets: Asset[];
  activity: Activity[];
  snapshots: Snapshot[];
  alert: { enabled: boolean; thresholdPct: number; product: GoldProduct };
  alertHistory: AlertHistory[];
  goals: Goal[];
  zakat: { includeJewelry: boolean; method: 'pure' | 'gross'; haulStart: string | null; monthlyReminder: boolean; lastReminder: string | null };
  zakatReminders: { id: string; at: string; status: string }[];
}
