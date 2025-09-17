/** @type {import('next').NextConfig} */
const nextConfig = {
  // ✅ Performance optimizations
  swcMinify: true,
  compress: true,

  // ✅ Optimize images and static assets
  images: {
    domains: ['localhost'],
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 3600,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  // ✅ Experimental features for performance
  experimental: {
    typedRoutes: true,
    serverComponentsExternalPackages: ['framer-motion'],
    optimizeCss: true,
    optimizePackageImports: ['@heroicons/react'],
  },

  // ✅ TypeScript configuration
  typescript: {
    tsconfigPath: './tsconfig.json',
  },

  // ✅ ESLint configuration
  eslint: {
    dirs: ['src', 'pages', 'components', 'lib', 'utils'],
    ignoreDuringBuilds: false,
  },

  // ✅ Environment variables
  env: {
    CHAT_GATEWAY_URL: process.env.CHAT_GATEWAY_URL || 'http://localhost:4000',
    NLU_PIPELINE_URL: process.env.NLU_PIPELINE_URL || 'http://localhost:8001',
  },

  // ✅ Enhanced webpack configuration
  webpack: (config, { buildId, dev, isServer, defaultLoaders, webpack }) => {
    // Optimize bundle size
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
    }

    // ✅ Production optimizations
    if (!dev) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          chunks: 'all',
          cacheGroups: {
            vendor: {
              test: /[\\/]node_modules[\\/]/,
              name: 'vendors',
              chunks: 'all',
            },
            common: {
              minChunks: 2,
              chunks: 'all',
              enforce: true,
            },
          },
        },
      }

      // ✅ Tree shaking optimization
      config.optimization.usedExports = true
      config.optimization.sideEffects = false
    }

    // ✅ Development source maps
    if (dev) {
      config.devtool = 'eval-cheap-module-source-map'
    }

    return config
  },

  // ✅ Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
        ],
      },
    ]
  },

  // ✅ Redirect optimization
  async redirects() {
    return [
      {
        source: '/chat',
        destination: '/',
        permanent: false,
      },
    ]
  },

  // ✅ Compression and caching
  async rewrites() {
    return []
  },

  // ✅ Output optimization
  output: 'standalone',
  trailingSlash: false,

  // ✅ Performance monitoring
  analyticsId: process.env.ANALYTICS_ID,
}

module.exports = nextConfig
