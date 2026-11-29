import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const isDev = process.env.NODE_ENV === "development";

// Content Security Policy: nur eigene Quellen. Supabase wird ausschliesslich serverseitig
// angesprochen, Bilder laufen über /_next/image. 'unsafe-inline' braucht Next.js ohne Nonces.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Kartenkacheln der Landeskarte (swisstopo, Open Government Data)
  "img-src 'self' blob: data: https://wmts.geo.admin.ch",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    // Standort nur für die eigene Seite (GPS-Tracking beim Marsch), sonst alles gesperrt
    value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  experimental: {
    // Besuchte Seiten 30 s im Client-Cache behalten → Tab-Wechsel ohne Warten.
    // Speichern (Server Actions mit revalidatePath) leert den Cache sofort.
    staleTimes: { dynamic: 30 },
  },
  images: {
    // Optimierte Bilder 31 Tage cachen (statt 4 h): Quellen sind statisch bzw. haben eindeutige Namen
    minimumCacheTTL: 2678400,
    // Profilbilder aus dem öffentlichen Supabase-Storage-Bucket "avatars"
    remotePatterns: supabaseUrl
      ? [new URL(`${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/avatars/**`)]
      : [],
  },
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
