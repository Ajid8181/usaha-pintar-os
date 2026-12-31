"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

export interface FaqItem {
  q: string;
  a: string;
}

export function LandingFaq({ items }: { items: FaqItem[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y landing-hairline border-y landing-hairline">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        const panelId = `faq-panel-${idx}`;
        return (
          <div key={item.q}>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-emerald-500 cursor-pointer"
            >
              <span className="text-base font-bold tracking-tight sm:text-[17px]">
                {item.q}
              </span>
              <span
                aria-hidden="true"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full landing-surface-subtle transition-transform duration-300 ${
                  isOpen ? "rotate-45 text-emerald-500" : "landing-muted"
                }`}
              >
                <Plus className="h-4 w-4" />
              </span>
            </button>
            <div id={panelId} data-open={isOpen} className="faq-content-grid">
              <div className="faq-content-inner">
                <p className="pb-5 pr-8 text-sm leading-relaxed landing-muted sm:text-[15px]">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
