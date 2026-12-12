# Animasi Lottie

Belum ada file animasi yang dibundel. Komponen `LottieSlot` (src/components/Motion.tsx) saat ini
menampilkan fallback SVG/CSS. Untuk mengaktifkan Lottie:

1. Unduh file `.json` berlisensi (mis. dari LottieFiles) dan simpan di folder ini, contoh `success.json`.
2. `import success from '../animations/success.json';`
3. `<LottieSlot animationData={success} fallback={<SuccessMark />} />`

Gunakan file kecil (< 50 KB) dan jangan loop tanpa henti. Animasi otomatis dimatikan bila
pengguna mengaktifkan `prefers-reduced-motion`.
