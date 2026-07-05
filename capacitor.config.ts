import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.vietorder.pos",
  appName: "VietOrder POS",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
