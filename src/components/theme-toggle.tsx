"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "dark" | "light";

const THEME_EVENT = "upos-theme-change";

function subscribeTheme(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getThemeSnapshot(): Theme {
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "light" ? "light" : "dark";
}

function getServerThemeSnapshot(): Theme {
  return "dark";
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const isDark = theme === "dark";

  function toggleTheme() {
    const next: Theme = isDark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("upos_theme", next);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggleTheme}
      aria-label={isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      title={isDark ? "Mode Gelap aktif — ketuk untuk Terang" : "Mode Terang aktif — ketuk untuk Gelap"}
      className={`theme-toggle-track shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent ${className}`}
    >
      {/* Subtle background slot icons */}
      <span
        aria-hidden="true"
        className={`flex h-7 w-7 items-center justify-center ${
          isDark ? "text-amber-300/45" : "opacity-0"
        }`}
      >
        <Sun className="h-3.5 w-3.5 theme-toggle-icon" />
      </span>
      <span
        aria-hidden="true"
        className={`flex h-7 w-7 items-center justify-center ${
          isDark ? "opacity-0" : "text-slate-500/70"
        }`}
      >
        <Moon className="h-3.5 w-3.5 theme-toggle-icon" />
      </span>

      {/* Sliding emerald / solar thumb */}
      <span aria-hidden="true" className="theme-toggle-thumb">
        {isDark ? (
          <Moon className="h-3.5 w-3.5 stroke-[2.2] theme-toggle-icon -rotate-12" />
        ) : (
          <Sun className="h-3.5 w-3.5 stroke-[2.2] theme-toggle-icon rotate-12" />
        )}
      </span>
    </button>
  );
}
