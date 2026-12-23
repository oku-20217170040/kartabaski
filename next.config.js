/** @type {import('next').NextConfig} */
const { withSentryConfig } = require('@sentry/nextjs');

const nextConfig = {
  // Yalnızca Docker/VPS derlemesinde (DOCKER_BUILD=1) bağımsız çıktı; Vercel derlemesi değişmez
  ...(process.env.DOCKER_BUILD === '1' ? { output: 'standalone' } : {}),
  // Dekont okuyucu (pdf.js) paketlenmeden node_modules'tan yüklenir.
  experimental: { serverComponentsExternalPackages: ['unpdf'] },
  async redirects() {
    return [
      { source: '/konfigurator', destination: '/', permanent: true },
      { source: '/yilbasi', destination: '/kis', permanent: true },
      { source: '/sablonlar/yilbasi', destination: '/sablonlar/kis', permanent: true },
      // Ürünün eski adresi (üç tireli): blog yazıları ve dış bağlantılar buraya gidiyor
      { source: '/urun/seramik-kahve-fincani---kisiye-ozel-baski', destination: '/urun/seramik-kahve-fincani-kisiye-ozel-baski', permanent: true },
      // Yayından kaldırılan yazılar (geri alınabilir olduğu için geçici yönlendirme)
      ...[
        'yilbasi-aile-fotografli-kupa', 'yilbasi-cekilisi-hediyesi', 'yilbasi-sihirli-kupa-surprizi',
        'yilbasi-kupa-siparisi-zamanlamasi', 'yilbasi-hediyesi-kupa-rehberi', 'kurumsal-yilbasi-hediyesi',
        'yilbasi-kupa-tasarim-fikirleri',
      ].map((slug) => ({ source: `/blog/${slug}`, destination: '/blog', permanent: false })),
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=()' },
        ],
      },
      // Adresi gizli sayfalardan çıkışta yol gönderilmez: sonraki sayfadaki Pixel yönlendiren adresi okur.
      // Aynı başlık iki kez eşleşirse sonraki geçerlidir.
      ...['/siparis/:path*', '/yorum/:path*', '/video/:path*'].map((source) => ({
        source,
        headers: [{ key: 'Referrer-Policy', value: 'strict-origin' }],
      })),
      {
        source: '/tasarla/:slug',
        has: [{ type: 'query', key: 'paylasim' }],
        headers: [{ key: 'Referrer-Policy', value: 'strict-origin' }],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: `/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dwulzfmlu'}/**`,
      },
    ],
  },
};

module.exports = withSentryConfig(nextConfig, {
  silent: true,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
});
