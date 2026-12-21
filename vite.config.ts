 VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.png',
          'apple-touch-icon.png',
        ],
        manifest: {
          id: '/',
          name: 'DOM Digitalizador - I. Municipalidad de El Tabo',
          short_name: 'DOM El Tabo',
          description:
            'Plataforma oficial de digitalización de expedientes de la Dirección de Obras Municipales de El Tabo.',
          theme_color: '#17375e',
          background_color: '#ebebeb',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          // Never intercept page navigations with an outdated precached index.html
          navigateFallback: null,
          globPatterns: ['**/*.{js,css,ico,png,svg,woff,woff2}'],
          globIgnores: [
            '**/officeFiles*',
            '**/dom_digitalizador_code*',
            '**/*.exe',
            '**/*.zip',
            '**/assets/aistudio/image_*',
            '**/assets/aistudio/test_screenshot*',
            '**/assets/aistudio/Paste_*',
          ],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({request}) => request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'app-html-cache',
                networkTimeoutSeconds: 3,
                expiration: {
                  maxEntries: 5,
                  maxAgeSeconds: 60 * 60 * 24,
                },
              },
            },
            {
              urlPattern: /\/assets\/.*\.js$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'app-lazy-chunks-cache',
                expiration: {
                  maxEntries: 40,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
              },
            },
          ],
        },
      }),
