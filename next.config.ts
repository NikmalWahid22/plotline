import type { NextConfig } from "next";

// Header keamanan ringan untuk semua halaman. Tidak mengubah tampilan.
// CSP sengaja belum dipasang (butuh nonce untuk script inline Next.js): masuk backlog fase pembaruan.
const securityHeaders = [
  // Browser tidak boleh menebak tipe file (mis. .ics tidak dibaca sebagai HTML).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Halaman tidak boleh ditanam di iframe situs lain (anti clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // URL lengkap (memuat ID ide) tidak dikirim ke situs lain saat klik tautan keluar.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Plotline tidak memakai kamera, mikrofon, atau lokasi.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;