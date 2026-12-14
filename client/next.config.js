const path = require('path')
const { withSentryConfig } = require('@sentry/nextjs/config')

const moduleExports = {
  trailingSlash: true,
  experimental: {
    // Not enabled automatically because we have a custom webpack config.
    // Runs the client/server/edge compilations in worker processes that
    // release their memory on exit, instead of accumulating it in the main
    // build process. Keeps Vercel builds under the container memory limit.
    webpackBuildWorker: true,
    // Trades a little build speed for a lower peak memory footprint.
    webpackMemoryOptimizations: true,
  },
  env: {
    ALCHEMY_API_KEY: process.env.ALCHEMY_API_KEY,
    GNOSIS_QUICKNODE_API_KEY: process.env.GNOSIS_QUICKNODE_API_KEY,
    BSC_QUICKNODE_API_KEY: process.env.BSC_QUICKNODE_API_KEY,
    APP_ENV: process.env.APP_ENV,
    ETH_ENS: process.env.ETH_ENS,
    SENTRY_DSN: process.env.SENTRY_DSN,
    WALLETCONNECT_PROJECT_ID: process.env.WALLETCONNECT_PROJECT_ID,
    SERVER_ORIGIN: process.env.SERVER_ORIGIN,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  onDemandEntries: {
    // period (in ms) where the server will keep pages in the buffer
    maxInactiveAge: 120 * 1000,
    // number of pages that should be kept simultaneously without being disposed
    pagesBufferLength: 3,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,OPTIONS' },
          // Prevents the page from being loaded in an iframe (clickjacking prevention)
          {
            key: 'Content-Security-Policy',
            value: `frame-ancestors https://app.safe.global;`,
          },
          // robots.txt allows crawling so search engines can read this header and drop
          // already-listed URLs; a robots.txt disallow would hide it from them.
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ]
  },
  async redirects() {
    return [
      {
        source: '/splits/:splitId/',
        destination: '/accounts/:splitId',
        permanent: false,
      },
      {
        source: '/splits/:splitId/edit/',
        destination: '/accounts/:splitId/edit',
        permanent: false,
      },
      {
        source: '/splits/:splitId/transfer/',
        destination: '/accounts/:splitId/transfer',
        permanent: false,
      },
      {
        source: '/splits/',
        destination: '/accounts',
        permanent: false,
      },
      {
        source: '/split/',
        destination: '/new/split',
        permanent: false,
      },
      {
        source: '/waterfall/',
        destination: '/new/waterfall',
        permanent: false,
      },
      {
        source: '/new/recoup/',
        destination: '/new/waterfall',
        permanent: false,
      },
    ]
  },
  sassOptions: {
    includePaths: [path.join(__dirname, 'src')],
    prependData: `@import "styles/variables";`,
  },
  webpack: (config, { isServer }) => {
    // https://github.com/rainbow-me/rainbowkit/blob/main/examples/with-next-app/next.config.js
    // https://github.com/WalletConnect/walletconnect-monorepo/issues/1908

    config.resolve.fallback = { fs: false, net: false, tls: false }
    config.externals.push('pino-pretty', 'lokijs', 'encoding')

    // smart-order-router v4 ships an ESM build (build/module/) and a CJS build
    // (build/main/). Its providers/index.js does `export * from
    // './caching-token-provider'` and `export * from './token-provider'`,
    // forming a cycle that webpack's ESM `export *` getter chain can't unwind
    // — `DAI_OPTIMISM_SEPOLIA` reads as undefined at module init. CJS handles
    // the same cycle fine because `require()` returns the partially-populated
    // exports object that gets backfilled. Force the CJS build for both
    // server and client bundles to dodge the ESM getter race.
    config.resolve.alias = {
      ...config.resolve.alias,
      '@uniswap/smart-order-router': path.resolve(
        __dirname,
        'node_modules/@uniswap/smart-order-router/build/main/index.js',
      ),
    }

    if (isServer) {
      // Prevent indexedDB errors in Vercel server functions.
      // @walletconnect/keyvaluestorage's ESM build uses idb-keyval which
      // accesses indexedDB. This leaks into server chunks via:
      //   useConnectModal (rainbowkit) → walletconnect → idb-keyval → indexedDB
      // Stubbing idb-keyval on the server lets WalletConnect's built-in
      // try/catch fall back to localStorage/memory storage instead.
      config.resolve.alias = {
        ...config.resolve.alias,
        'idb-keyval': path.resolve(__dirname, 'src/stubs/idb-keyval.js'),
      }
    } else {
      // smart-order-router v4 re-exports tenderly-simulation-provider from its
      // top-level index, which requires `brotli`. The brotli package ships an
      // Emscripten-compiled asm.js blob that references a `Browser` global
      // only defined inside the Emscripten runtime shell. Loaded in a normal
      // browser bundle it throws "ReferenceError: Browser is not defined" on
      // module init and blanks the page. We never hit the Tenderly simulation
      // path on the client, so stubbing brotli out of the client bundle is
      // safe.
      config.resolve.alias = {
        ...config.resolve.alias,
        brotli: false,
      }
    }

    return config
  },
}

// https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/#extend-your-nextjs-configuration
const sentryBuildOptions = {
  // Source-map upload also needs SENTRY_AUTH_TOKEN in the build environment;
  // without it the plugin skips upload.
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: true, // Suppresses all logs
}

// Make sure adding Sentry options is the last code to run before exporting, to
// ensure that your source maps include changes from all other Webpack plugins
module.exports = withSentryConfig(moduleExports, sentryBuildOptions)
