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
    <div className="divide-y lp-border border-y lp-border">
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
              className="flex w-full items-center justify-between gap-6 py-5 text-left transition-colors duration-150 hover:opacity-80 cursor-pointer"
            >
              <span className="text-[16px] font-medium lp-ink sm:text-[17px]">
                {item.q}
              </span>
              <Plus
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 stroke-[1.5] lp-muted transition-transform duration-200 ease-out ${
                  isOpen ? "rotate-45" : ""
                }`}
              />
            </button>
            <div id={panelId} data-open={isOpen} className="faq-content-grid">
              <div className="faq-content-inner">
                <p className="max-w-2xl pb-6 text-[15px] leading-relaxed lp-ink-2">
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
