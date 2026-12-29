import { withSentryConfig } from "@sentry/nextjs";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

// Slugs renombrados que Google todavía conoce (los del catálogo los resuelve el middleware)
const legacySlugs = require("./src/lib/config/legacySlugs.json");

// Bundle analyzer (activate with: ANALYZE=true npm run build)
const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
});

// PWA
const defaultCache = require("next-pwa/cache");
const withPWA = require("next-pwa")({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  skipWaiting: true,
  cleanupOutdatedCaches: true,
  buildExcludes: [/app-build-manifest\.json$/, /middleware-manifest\.json$/, /\.map$/],
  publicExcludes: ['!images/**/*', '!~partytown/**/*', '!robots.txt', '!sitemap*.xml', '!noprecache/**/*'],
  runtimeCaching: [
    // Admin, API y Supabase: nunca cachear, siempre red directa
    // Nota: urlPattern se testa contra la URL completa (https://...), no solo el pathname
    {
      urlPattern: ({ url }) =>
        url.pathname.startsWith("/admin") || url.pathname.startsWith("/api"),
      handler: "NetworkOnly",
    },
    {
      urlPattern: /^https:\/\/[a-z0-9]+\.supabase\.co\/.*/i,
      handler: "NetworkOnly",
    },
    // Resto: estrategia por defecto de next-pwa
    ...defaultCache,
  ],
});

/** Direcciones viejas del panel → la pestaña donde quedó cada pantalla. */
const ADMIN_TABS = {
  '/admin/equipos': '/admin/catalogo?tab=equipos',
  '/admin/ligas': '/admin/catalogo?tab=ligas',
  '/admin/categorias': '/admin/catalogo?tab=categorias',
  '/admin/marcas': '/admin/catalogo?tab=marcas',
  '/admin/estilos': '/admin/catalogo?tab=estilos',
  '/admin/clientes': '/admin/orders?tab=clientes',
  '/admin/analiticas': '/admin/orders?tab=analiticas',
  '/admin/settings/special-banners': '/admin/escaparate?tab=special',
  '/admin/settings/marquesina': '/admin/escaparate?tab=marquesina',
  '/admin/settings/torneos': '/admin/escaparate?tab=matchday',
  '/admin/settings/estilos-home': '/admin/escaparate?tab=estilos',
  '/admin/settings/temporada': '/admin/escaparate?tab=temporada',
  '/admin/settings/admins': '/admin/settings?tab=admins',
  '/admin/settings/activity': '/admin/settings?tab=activity',
  '/admin/settings/tasa-cambio': '/admin/settings?tab=tasa-cambio',
  '/admin/settings/trash': '/admin/settings?tab=trash',
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  /**
   * 🖼️ Configuración de imágenes remotas
   * - Usamos remotePatterns en lugar de domains (deprecated en Next.js 14+)
   * - Más seguro: permite especificar protocolo y rutas
   */
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.imgur.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '90mas5.store',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'fhvxolslqrrkefsvbcrq.supabase.co',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'a.espncdn.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
    ],
    // 🎨 Permitir SVG en el componente Image (necesario para logos de bancos)
    dangerouslyAllowSVG: true,
    contentDispositionType: 'inline',

    // 🚀 OPTIMIZACIÓN PROPIA: las fotos de Supabase se sirven desde versiones WebP generadas
    // al subir (src/lib/images). No usa Vercel Image Optimization → sin tope de 5K/mes.
    loader: 'custom',
    loaderFile: './src/lib/images/imageLoader.ts',
    deviceSizes: [640, 828, 1080, 1200], // Breakpoints esenciales (se mapean a las versiones generadas)
    imageSizes: [64, 128, 256, 384], // Tamaños de íconos/miniaturas esenciales
  },

  async redirects() {
    return [
      // Contacto y preguntas frecuentes compartían /conectar; ahora son /contacto y /ayuda
      { source: '/conectar', destination: '/contacto', statusCode: 301 },
      // El perfil se quitó: lo que la gente busca ahí son sus pedidos
      { source: '/perfil', destination: '/mis-pedidos', statusCode: 301 },
      // Pantallas del panel que ahora son pestañas
      ...Object.entries(ADMIN_TABS).map(([source, destination]) => ({ source, destination, permanent: false })),
      ...Object.entries(legacySlugs.producto).map(([oldSlug, newSlug]) => ({
        source: `/producto/${oldSlug}`,
        destination: `/producto/${newSlug}`,
        statusCode: 301,
      })),
    ];
  },

  /**
   * 🛡️ Headers de seguridad para producción
   */
  async headers() {
    // unsafe-eval solo en desarrollo (Next.js HMR lo requiere).
    // En producción se elimina para fortalecer la CSP.
    const isDev = process.env.NODE_ENV === 'development';
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              `script-src 'self' blob: ${isDev ? "'unsafe-eval' " : ""}'unsafe-inline' https://connect.facebook.net https://*.facebook.com https://www.google-analytics.com https://www.googletagmanager.com https://va.vercel-scripts.com`,
              `script-src-elem 'self' blob: ${isDev ? "'unsafe-eval' " : ""}'unsafe-inline' https://connect.facebook.net https://*.facebook.com https://www.google-analytics.com https://www.googletagmanager.com https://va.vercel-scripts.com`,
              "script-src-attr 'none'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' blob: data: https://a.espncdn.com https://i.imgur.com https://res.cloudinary.com https://upload.wikimedia.org https://90mas5.store https://fhvxolslqrrkefsvbcrq.supabase.co https://*.facebook.com https://www.google-analytics.com https://www.googletagmanager.com https://cdn.jsdelivr.net https://pixelpay.app https://*.pixelpay.app https://*.cloudfront.net",
              "media-src 'self' blob: data: https://fhvxolslqrrkefsvbcrq.supabase.co https://res.cloudinary.com https://i.imgur.com",
              "font-src 'self' data:",
              "worker-src 'self' blob:",
              "frame-src 'self' https://pixelpay.app https://*.pixelpay.app https://pixelpay.dev https://*.pixelpay.dev https://front-3ds-sandbox.n1co.com https://front-3ds.n1co.com https://*.n1co.com https://*.n1co.shop",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self' https://pixelpay.app https://*.pixelpay.app https://pixelpay.dev https://*.pixelpay.dev https://front-3ds-sandbox.n1co.com https://front-3ds.n1co.com",
              "frame-ancestors 'none'",
              "connect-src 'self' blob: data: https://site.api.espn.com https://*.espn.com https://*.espncdn.com https://*.facebook.com https://connect.facebook.net https://www.google-analytics.com https://www.googletagmanager.com https://fhvxolslqrrkefsvbcrq.supabase.co wss://fhvxolslqrrkefsvbcrq.supabase.co https://va.vercel-scripts.com https://pixelpay.app https://*.pixelpay.app https://pixelpay.dev https://*.pixelpay.dev https://front-3ds-sandbox.n1co.com https://front-3ds.n1co.com",
              "upgrade-insecure-requests",
            ].join('; '),
          },
        ],
      },
      // Cache Control para assets estáticos
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/fonts/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/:all*(svg|jpg|jpeg|png|webp|avif|gif)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Páginas públicas: no-cache permite bfcache (back/forward navigation)
      {
        source: '/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-cache, max-age=0, must-revalidate',
          },
        ],
        missing: [
          { type: 'header', key: 'next-router-prefetch' },
          { type: 'header', key: 'purpose', value: 'prefetch' },
        ],
      },
      // Páginas sensibles: no-store (checkout, pagar, admin, api)
      {
        source: '/(checkout|pagar|admin|api)/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-cache, no-store, max-age=0, must-revalidate',
          },
        ],
        missing: [
          { type: 'header', key: 'next-router-prefetch' },
          { type: 'header', key: 'purpose', value: 'prefetch' },
        ],
      },
    ];
  },
  // ⚡ Configuración de Rewrites para Partytown (CORS Proxy)
  async rewrites() {
    return [
      {
        source: '/~partytown/:path*',
        destination: '/~partytown/:path*',
      },
      // Proxy para Google Analytics / GTM
      {
        source: '/proxytown/google-analytics/:path*',
        destination: 'https://www.google-analytics.com/:path*',
      },
      {
        source: '/proxytown/googletagmanager/:path*',
        destination: 'https://www.googletagmanager.com/:path*',
      },
      {
        source: '/proxytown/facebook/:path*',
        destination: 'https://connect.facebook.net/:path*',
      },
    ];
  },

  /**
   * 🚀 Optimizaciones para producción
   */
  poweredByHeader: false, // Oculta el header "X-Powered-By: Next.js"

  /**
   * 📦 Configuración de compilación
   */
  compiler: {
    // Elimina console.log en producción (excepto console.error y console.warn)
    removeConsole: process.env.NODE_ENV === 'production'
      ? { exclude: ['error', 'warn'] }
      : false,
  },

  /**
   * ⚡ Optimizaciones de rendimiento (Lighthouse recommendations)
   */
  compress: true, // Habilitar compresión gzip

  /**
   * 🔬 Características experimentales para mejor rendimiento
   */
  experimental: {
    optimizeCss: true, // Re-enabled con configuración mejorada
    optimizePackageImports: [
      'framer-motion',
      'lucide-react',
      'canvas-confetti',
      'clsx',
      'tailwind-merge',
    ], // Optimizar imports grandes
    serverComponentsExternalPackages: ['@sentry/nextjs', '@sentry/node', '@opentelemetry/api'],
  },

  /**
   * 📊 Configuración de webpack para optimizaciones adicionales
   */
  webpack: (config) => {
    return config;
  },
};

export default withSentryConfig(withBundleAnalyzer(withPWA(nextConfig)), {
  // Subir source maps solo en CI/CD para no exponer código en dev
  silent: true,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,

  // Ocultar source maps del bundle público
  hideSourceMaps: true,

  webpack: {
    // Eliminar logging de debug de Sentry (reemplaza disableLogger)
    treeshake: {
      removeDebugLogging: true,
    },

    // Tree-shaking de Sentry para reducir bundle size
    automaticVercelMonitors: false,

    // Deshabilitar anotaciones de componentes React — previene errores de hidratación
    // (inyecta data-sentry-component attrs que deben coincidir SSR↔CSR exactamente)
    reactComponentAnnotation: {
      enabled: false,
    },
  },
});
