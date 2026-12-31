"use client";

import { useSyncExternalStore } from "react";

export const MOTION_EASE = "power3.out";
export const CSS_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export interface MotionCapabilities {
  reduced: boolean;
  lite: boolean;
  allowPin: boolean;
  allowTilt: boolean;
}

interface NetworkInfoLike {
  saveData?: boolean;
}

interface NavigatorWithHints extends Navigator {
  connection?: NetworkInfoLike;
  deviceMemory?: number;
}

const DEFAULT_CAPABILITIES: MotionCapabilities = {
  reduced: false,
  lite: false,
  allowPin: false,
  allowTilt: false,
};

let cachedCapabilities: MotionCapabilities = DEFAULT_CAPABILITIES;
let cachedKey = "";

function computeCapabilities(): MotionCapabilities {
  if (typeof window === "undefined") return DEFAULT_CAPABILITIES;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nav = window.navigator as NavigatorWithHints;
  const saveData = Boolean(nav.connection?.saveData);
  const lowMemory = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;
  const lite = reduced || saveData || lowMemory;
  const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const key = `${reduced}|${lite}|${isDesktop}|${canHover}`;
  if (key !== cachedKey) {
    cachedKey = key;
    cachedCapabilities = {
      reduced,
      lite,
      allowPin: isDesktop && !lite,
      allowTilt: isDesktop && canHover && !reduced,
    };
  }
  return cachedCapabilities;
}

function subscribeMotion(callback: () => void) {
  if (typeof window === "undefined") return () => undefined;
  const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mqDesktop = window.matchMedia("(min-width: 1024px)");
  const mqHover = window.matchMedia("(hover: hover) and (pointer: fine)");

  mqReduced.addEventListener("change", callback);
  mqDesktop.addEventListener("change", callback);
  mqHover.addEventListener("change", callback);
  return () => {
    mqReduced.removeEventListener("change", callback);
    mqDesktop.removeEventListener("change", callback);
    mqHover.removeEventListener("change", callback);
  };
}

export function useMotionCapabilities(): MotionCapabilities {
  return useSyncExternalStore(
    subscribeMotion,
    computeCapabilities,
    () => DEFAULT_CAPABILITIES
  );
}
