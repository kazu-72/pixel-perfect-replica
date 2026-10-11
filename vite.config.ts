// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  // Outside Lovable (e.g. Codemagic) nitro would default to .output/public. Pin the same
  // dist/ layout Lovable uses so Capacitor's webDir (dist/client) exists in every environment.
  // Inside Lovable these values are overridden with identical ones, so the website build is unchanged.
  nitro: {
    output: { dir: "dist", serverDir: "dist/server", publicDir: "dist/client" },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    // Prerender every screen to static HTML so the build can be packaged with Capacitor.
    pages: [
      { path: "/" },
      { path: "/tools" },
      { path: "/tools/speaker-test" },
      { path: "/tools/tone" },
      { path: "/tools/meter" },
      { path: "/history" },
      { path: "/settings" },
    ],
    prerender: { enabled: true, autoStaticPathsDiscovery: false },
  },
});
