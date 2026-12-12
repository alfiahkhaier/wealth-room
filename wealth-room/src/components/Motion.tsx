import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react';

const Lottie = lazy(() => import('lottie-react'));

export function usePrefersReducedMotion() {
  const [r, setR] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setR(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return r;
}

/**
 * Slot animasi Lottie. Belum ada file animasi yang dibundel, jadi `fallback` (SVG/CSS) yang tampil.
 * Untuk mengaktifkan Lottie: simpan JSON di src/animations/, import, lalu kirim sebagai `animationData`.
 */
export function LottieSlot({ animationData, fallback, loop = false, size = 120 }: { animationData?: object; fallback: ReactNode; loop?: boolean; size?: number }) {
  const reduced = usePrefersReducedMotion();
  if (!animationData || reduced) return <>{fallback}</>;
  return (
    <Suspense fallback={<>{fallback}</>}>
      <Lottie animationData={animationData} loop={loop} style={{ width: size, height: size }} />
    </Suspense>
  );
}

/** Animasi sukses (fallback SVG): lingkaran + centang tergambar sekali. */
export function SuccessMark({ size = 72 }: { size?: number }) {
  return (
    <svg viewBox="0 0 72 72" width={size} height={size} aria-hidden="true" className="wr-success">
      <circle cx="36" cy="36" r="30" fill="#E7F2EE" />
      <circle cx="36" cy="36" r="30" fill="none" stroke="#168568" strokeWidth="3" className="wr-draw-circle" />
      <path d="M24 37l8 8 16-17" fill="none" stroke="#168568" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="wr-draw-check" />
    </svg>
  );
}

/** Animasi pertumbuhan (fallback SVG): garis naik digambar sekali saat tampil. */
export function GrowthLine({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 80" className={className} aria-hidden="true" preserveAspectRatio="none">
      <path d="M0 70 C40 66 60 58 90 52 S140 40 160 30 200 14 220 8" fill="none" stroke="#D5AF62" strokeWidth="2.5" className="wr-draw-line" />
    </svg>
  );
}
