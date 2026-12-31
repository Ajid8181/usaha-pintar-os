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
    <div className="divide-y divide-[#142033]/14 border-y border-[#142033]/14">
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
              className="flex min-h-[56px] w-full items-center justify-between gap-6 py-4 text-left transition-colors duration-150 hover:text-[#047857] cursor-pointer"
            >
              <span className="text-[16px] font-semibold text-[#142033] sm:text-[17px]">
                {item.q}
              </span>
              <Plus
                aria-hidden="true"
                className={`h-5 w-5 shrink-0 stroke-[1.75] text-[#475569] transition-transform duration-200 ease-out ${
                  isOpen ? "rotate-45 text-[#047857]" : ""
                }`}
              />
            </button>
            <div id={panelId} data-open={isOpen} className="faq-content-grid">
              <div className="faq-content-inner">
                <p className="max-w-2xl pb-5 text-[15px] leading-relaxed text-[#475569]">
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
