import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.usahapintar.os",
  appName: "Usaha Pintar OS",
  webDir: "android-web",
  backgroundColor: "#04120d",
  server: {
    url: "https://usaha-pintar-os.vercel.app/dashboard",
    cleartext: false,
    androidScheme: "https",
    allowNavigation: [
      "usaha-pintar-os.vercel.app",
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
