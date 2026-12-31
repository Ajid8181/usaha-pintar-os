"use client";

export type LandingCtaName =
  | "cta_register_nav"
  | "cta_register_hero"
  | "cta_register_calc"
  | "cta_register_closing"
  | "cta_register_sticky_mobile"
  | "cta_demo_hero"
  | "cta_whatsapp_faq"
  | "cta_whatsapp_footer"
  | "cta_instagram_faq"
  | "cta_instagram_footer";

type GtagFn = (command: "event", eventName: string, params?: Record<string, string>) => void;

interface WindowWithAnalytics extends Window {
  gtag?: GtagFn;
  dataLayer?: Array<Record<string, string>>;
}

/**
 * Wrapper event klik CTA tanpa dependency tambahan.
 * Aman bila belum ada provider analytics; siap meneruskan ke gtag/dataLayer.
 */
export function trackLandingCta(
  eventName: LandingCtaName,
  location: string
): void {
  if (typeof window === "undefined") return;
  const win = window as WindowWithAnalytics;
  if (typeof win.gtag === "function") {
    win.gtag("event", eventName, { location });
  } else if (Array.isArray(win.dataLayer)) {
    win.dataLayer.push({ event: eventName, location });
  }
}
