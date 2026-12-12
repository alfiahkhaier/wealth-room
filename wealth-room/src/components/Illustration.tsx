import type { IllustrationKey } from '../lib/types';

/**
 * Ilustrasi flat vector WEALTH ROOM — satu gaya untuk semua kategori:
 * latar lingkaran lembut, bentuk geometris Deep Forest + Champagne Gold, bayangan tipis.
 * Tidak memakai foto produk.
 */
const F = '#142C2B', F2 = '#263B35', G = '#D5AF62', GL = '#E9D8AC', W = '#FFFFFF', M = '#C9D2CC';

const art: Record<IllustrationKey, JSX.Element> = {
  goldbar: (<g><path d="M22 62 30 46h26l8 16z" fill={G}/><path d="M30 46h26l-4-8H34z" fill={GL}/><path d="M36 62 44 46h26l8 16z" fill="#C79B45"/><path d="M44 46h26l-4-8H48z" fill={GL}/><path d="M29 50h12" stroke={W} strokeWidth="2" strokeLinecap="round" opacity=".7"/></g>),
  goldcoin: (<g><circle cx="44" cy="50" r="18" fill="#C79B45"/><circle cx="48" cy="46" r="18" fill={G}/><circle cx="48" cy="46" r="12" fill="none" stroke={GL} strokeWidth="2.5"/><path d="M48 39v14M44 42h6a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h6" stroke={F} strokeWidth="2" fill="none" strokeLinecap="round"/></g>),
  laptop: (<g><rect x="24" y="30" width="48" height="31" rx="4" fill={F}/><rect x="28" y="34" width="40" height="23" rx="2" fill={F2}/><path d="M33 51l8-7 6 4 9-9" stroke={G} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/><path d="M18 62h60l-4 6H22z" fill={M}/></g>),
  smartphone: (<g><rect x="34" y="22" width="28" height="52" rx="6" fill={F}/><rect x="37.5" y="28" width="21" height="38" rx="2" fill={F2}/><rect x="41" y="34" width="14" height="5" rx="2" fill={G}/><rect x="41" y="43" width="10" height="3" rx="1.5" fill={M}/><rect x="41" y="49" width="13" height="3" rx="1.5" fill={M}/><circle cx="48" cy="70" r="1.8" fill={GL}/></g>),
  camera: (<g><rect x="22" y="36" width="52" height="34" rx="6" fill={F}/><path d="M36 36l4-7h16l4 7z" fill={F2}/><circle cx="48" cy="53" r="11" fill={F2} stroke={G} strokeWidth="3"/><circle cx="48" cy="53" r="5" fill={GL}/><rect x="62" y="41" width="7" height="4" rx="1.5" fill={G}/></g>),
  car: (<g><path d="M18 58v-6l7-2 7-11h28l9 11 9 3v5z" fill={F}/><path d="M35 41h11v9H30zM50 41h9l6 9H50z" fill={GL}/><circle cx="32" cy="60" r="7" fill={F2}/><circle cx="32" cy="60" r="3" fill={G}/><circle cx="66" cy="60" r="7" fill={F2}/><circle cx="66" cy="60" r="3" fill={G}/></g>),
  motorcycle: (<g><circle cx="28" cy="60" r="10" fill="none" stroke={F} strokeWidth="5"/><circle cx="70" cy="60" r="10" fill="none" stroke={F} strokeWidth="5"/><path d="M28 60l14-14h14l14 14" stroke={F2} strokeWidth="4" fill="none" strokeLinejoin="round"/><path d="M40 44h18l-3 8H44z" fill={G}/><path d="M58 40l6-4h6" stroke={F} strokeWidth="3.5" strokeLinecap="round"/></g>),
  house: (<g><path d="M24 46 48 26l24 20v26H24z" fill={W}/><path d="M20 48 48 24l28 24" stroke={F} strokeWidth="5" fill="none" strokeLinejoin="round" strokeLinecap="round"/><rect x="42" y="54" width="12" height="18" rx="1.5" fill={G}/><rect x="29" y="51" width="9" height="9" rx="1.5" fill={F2}/><rect x="58" y="51" width="9" height="9" rx="1.5" fill={F2}/><path d="M20 72h56" stroke={M} strokeWidth="3" strokeLinecap="round"/></g>),
  land: (<g><path d="M14 66l20-9 18 6 30-12v18H14z" fill={F2}/><path d="M14 66l20-9 18 6 30-12" stroke={F} strokeWidth="3" fill="none" strokeLinejoin="round"/><path d="M50 30v26" stroke={F} strokeWidth="3"/><path d="M50 30h16l-4 5 4 5H50z" fill={G}/><circle cx="28" cy="48" r="5" fill={M}/></g>),
  handbag: (<g><path d="M38 40v-6a10 10 0 0 1 20 0v6" stroke={F} strokeWidth="4" fill="none"/><path d="M26 40h44l-4 32H30z" fill={F2}/><path d="M26 40h44v6H26z" fill={F}/><rect x="44" y="46" width="8" height="6" rx="1.5" fill={G}/></g>),
  watch: (<g><rect x="40" y="20" width="16" height="14" rx="3" fill={F2}/><rect x="40" y="62" width="16" height="14" rx="3" fill={F2}/><circle cx="48" cy="48" r="16" fill={F}/><circle cx="48" cy="48" r="12" fill={W} stroke={G} strokeWidth="2.5"/><path d="M48 41v7l5 4" stroke={F} strokeWidth="2.2" fill="none" strokeLinecap="round"/><rect x="64" y="45" width="4" height="6" rx="1" fill={G}/></g>),
  furniture: (<g><rect x="22" y="44" width="52" height="16" rx="5" fill={F2}/><rect x="26" y="34" width="44" height="14" rx="5" fill={F}/><rect x="18" y="46" width="10" height="16" rx="4" fill={F}/><rect x="68" y="46" width="10" height="16" rx="4" fill={F}/><path d="M26 62v6M70 62v6" stroke={G} strokeWidth="3" strokeLinecap="round"/></g>),
  silver: (<g><path d="M22 62 30 46h26l8 16z" fill="#B9C2C0"/><path d="M30 46h26l-4-8H34z" fill="#E4E9E7"/><circle cx="64" cy="44" r="12" fill="#9FAAA7"/><circle cx="64" cy="44" r="8" fill="none" stroke="#E4E9E7" strokeWidth="2"/><path d="M29 50h12" stroke={W} strokeWidth="2" strokeLinecap="round"/></g>),
  other: (<g><path d="M30 40l18-10 18 10v22L48 72 30 62z" fill={F2}/><path d="M30 40l18 10 18-10M48 50v22" stroke={F} strokeWidth="2.5" fill="none"/><path d="M39 35l18 10" stroke={G} strokeWidth="3.5"/></g>),
};

export function Illustration({ kind, size = 64, className = '', bg = true }: { kind: string; size?: number; className?: string; bg?: boolean }) {
  const k = (kind in art ? kind : 'other') as IllustrationKey;
  return (
    <svg viewBox="0 0 96 96" width={size} height={size} className={className} aria-hidden="true">
      {bg && <circle cx="48" cy="50" r="42" fill="#F1EBDD" />}
      <ellipse cx="48" cy="76" rx="28" ry="3.5" fill="#142C2B" opacity=".08" />
      {art[k]}
    </svg>
  );
}

export function Logo({ compact = false, light = true }: { compact?: boolean; light?: boolean }) {
  const c = light ? '#F6F4EE' : '#142C2B';
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">
        <path d="M20 4 4 16v20h32V16z" fill="none" stroke="#D5AF62" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M20 10 10 18v12h20V18z" fill="none" stroke="#D5AF62" strokeWidth="1.6" strokeLinejoin="round" opacity=".7" />
        <rect x="16" y="23" width="8" height="13" fill="#D5AF62" />
      </svg>
      {!compact && (
        <div className="leading-tight">
          <div className="font-head font-extrabold tracking-wide text-[15px]" style={{ color: c }}>WEALTH ROOM</div>
          <div className="text-[10.5px] opacity-70" style={{ color: c }}>Your Assets. Your Wealth. Your Future.</div>
        </div>
      )}
    </div>
  );
}
