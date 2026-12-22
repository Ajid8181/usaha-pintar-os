"use client";

import type { PaymentSettings, ReceiptSettings } from "@/lib/settings-types";
import { formatIDR } from "@/lib/utils";

interface ReceiptPreviewProps {
  businessName: string;
  businessAddress?: string;
  businessPhone?: string;
  logoUrl?: string | null;
  receiptSettings: ReceiptSettings;
  taxEnabled: boolean;
  taxLabel: string;
  taxPercent: number;
  paymentSettings: PaymentSettings;
}

export function ReceiptPreview({
  businessName,
  businessAddress,
  businessPhone,
  logoUrl,
  receiptSettings,
  taxEnabled,
  taxLabel,
  taxPercent,
  paymentSettings,
}: ReceiptPreviewProps) {
  const sampleSubtotal = 36000;
  const sampleTax = taxEnabled && taxPercent > 0 ? Math.round((sampleSubtotal * taxPercent) / 100) : 0;
  const sampleTotal = sampleSubtotal + sampleTax;
  const widthClass = receiptSettings.width === "80mm" ? "max-w-[300px]" : "max-w-[228px]";

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-100 p-4 flex flex-col items-center">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Pratinjau Struk ({receiptSettings.width})
      </p>
      <div
        className={`w-full ${widthClass} rounded-md border border-slate-300 bg-white p-3.5 font-mono text-[11px] leading-snug text-slate-900 shadow-xs`}
      >
        <div className="border-b border-dashed border-slate-400 pb-2 text-center space-y-1">
          {receiptSettings.show_logo && logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt="Logo usaha"
              className="mx-auto h-10 w-10 rounded object-contain"
            />
          )}
          <p className="font-bold text-xs uppercase">{businessName || "Nama Usaha"}</p>
          {businessAddress && <p className="text-[10px] text-slate-600">{businessAddress}</p>}
          {businessPhone && <p className="text-[10px] text-slate-600">WA: {businessPhone}</p>}
        </div>

        <div className="py-2 text-[10px] space-y-0.5 border-b border-dashed border-slate-400">
          <div className="flex justify-between">
            <span>No: INV-20261222-0001</span>
          </div>
          {receiptSettings.show_cashier && (
            <div className="flex justify-between">
              <span>Kasir:</span>
              <span>Budi</span>
            </div>
          )}
          {receiptSettings.show_customer && (
            <div className="flex justify-between">
              <span>Pelanggan:</span>
              <span>Pelanggan Umum</span>
            </div>
          )}
        </div>

        <div className="py-2 space-y-1.5 border-b border-dashed border-slate-400">
          <div>
            <p className="font-medium">Kopi Susu Gula Aren</p>
            <div className="flex justify-between text-[10px]">
              <span>2 x {formatIDR(18000)}</span>
              <span>{formatIDR(sampleSubtotal)}</span>
            </div>
          </div>
        </div>

        <div className="py-2 space-y-0.5 text-[10px]">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatIDR(sampleSubtotal)}</span>
          </div>
          {taxEnabled && taxPercent > 0 && (
            <div className="flex justify-between">
              <span>
                {taxLabel || "Pajak"} ({taxPercent}%)
              </span>
              <span>{formatIDR(sampleTax)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-1 text-xs font-bold">
            <span>TOTAL</span>
            <span>{formatIDR(sampleTotal)}</span>
          </div>
        </div>

        {(paymentSettings.bank_name || paymentSettings.account_number) && (
          <div className="mt-1 border-t border-dashed border-slate-400 pt-2 text-center text-[10px] text-slate-700 space-y-0.5">
            {paymentSettings.bank_name && <p className="font-semibold">{paymentSettings.bank_name}</p>}
            {paymentSettings.account_number && <p>{paymentSettings.account_number}</p>}
            {paymentSettings.account_name && <p>a.n. {paymentSettings.account_name}</p>}
          </div>
        )}

        <p className="mt-2 border-t border-dashed border-slate-400 pt-2 text-center text-[10px] text-slate-700 break-words">
          {receiptSettings.footer_text || "Terima kasih sudah belanja!"}
        </p>
      </div>
    </div>
  );
}
