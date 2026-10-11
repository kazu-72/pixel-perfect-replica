import type { CapacitorConfig } from "@capacitor/cli";

// Native iOS wrapper config. `npm run build` writes the prerendered static app to dist/client.
const config: CapacitorConfig = {
  appId: "com.clearwater.app",
  appName: "Clearwater",
  webDir: "dist/client",
  ios: {
    contentInset: "never",
  },
};

export default config;
