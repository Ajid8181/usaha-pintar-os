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
      title={isDark ? "Mode gelap" : "Mode terang"}
      className={`theme-toggle-track shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`flex h-6 w-6 items-center justify-center ${
          isDark ? "text-[#938c80]" : "opacity-0"
        }`}
      >
        <Sun className="h-3.5 w-3.5 stroke-[1.5] theme-toggle-icon" />
      </span>
      <span
        aria-hidden="true"
        className={`flex h-6 w-6 items-center justify-center ${
          isDark ? "opacity-0" : "text-[#6e655a]"
        }`}
      >
        <Moon className="h-3.5 w-3.5 stroke-[1.5] theme-toggle-icon" />
      </span>

      <span aria-hidden="true" className="theme-toggle-thumb">
        {isDark ? (
          <Moon className="h-3.5 w-3.5 stroke-[1.5] theme-toggle-icon" />
        ) : (
          <Sun className="h-3.5 w-3.5 stroke-[1.5] theme-toggle-icon" />
        )}
      </span>
    </button>
  );
}
