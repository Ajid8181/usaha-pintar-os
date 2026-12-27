import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.usahapintar.os",
  appName: "Usaha Pintar OS",
  webDir: "android-web",
  backgroundColor: "#04120d",
  server: {
    url: "https://usahapintaros.vercel.app/dashboard",
    cleartext: false,
    androidScheme: "https",
    allowNavigation: [
      "usahapintaros.vercel.app",
      "*.supabase.co",
      "*.google.com",
      "accounts.google.com",
    ],
  },
  android: {
    allowMixedContent: false,
    backgroundColor: "#04120d",
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
