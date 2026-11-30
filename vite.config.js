import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // "prompt" (not autoUpdate): a new version waits until the user
      // explicitly asks for it via the in-app update banner, rather than
      // silently swapping the app out from under an open session.
      registerType: "prompt",
      // We register the service worker ourselves via useRegisterSW (see
      // UpdateBanner.jsx) to drive that banner, instead of the plugin's
      // own auto-injected registration script.
      injectRegister: null,
      includeAssets: ["favicon-16.png", "favicon-32.png", "apple-touch-icon.png"],
      manifest: {
        name: "Tideline",
        short_name: "Tideline",
        description:
          "A quiet space to understand your energy, explore your emotions, and move through your days at your own pace.",
        theme_color: "#17161E",
        background_color: "#17161E",
        display: "standalone",
        start_url: "/",
        scope: "/",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Precache only the built app shell (JS/CSS/HTML/icons) — never API
        // responses. navigateFallback keeps client-side routing working
        // offline once the shell itself is cached.
        globPatterns: ["**/*.{js,css,html,svg,png,ico}"],
        navigateFallback: "/index.html",
        runtimeCaching: [
          {
            // Explicit, auditable: never let the service worker touch
            // Supabase traffic (auth, journal content, check-ins, state).
            // Belt-and-suspenders — a different origin wouldn't be caught
            // by the same-origin precache above regardless.
            urlPattern: ({ url }) => url.hostname.endsWith(".supabase.co"),
            handler: "NetworkOnly",
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "google-fonts-stylesheets" },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.js"],
  },
});
