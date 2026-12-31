"use client";

import dynamic from "next/dynamic";
import { LandingErrorBoundary } from "@/components/landing/landing-error-boundary";

function SectionFallback({ id, title }: { id: string; title: string }) {
  return (
    <section
      id={id}
      className="mx-auto max-w-6xl border-y border-[#142033]/12 px-4 py-16 sm:px-6 lg:px-8"
    >
      <h2 className="lp-section-title text-[#142033]">{title}</h2>
    </section>
  );
}

const DynamicHighlightsBento = dynamic(
  () =>
    import("@/components/landing/landing-highlights-bento").then(
      (m) => m.LandingHighlightsBento
    ),
  {
    loading: () => <SectionFallback id="sorotan" title="Sorotan sekilas" />,
  }
);

const DynamicDayStory = dynamic(
  () => import("@/components/landing/landing-day-story").then((m) => m.LandingDayStory),
  {
    loading: () => (
      <SectionFallback id="sehari" title="Sehari di kedaimu, dari buka toko sampai tutup kas" />
    ),
  }
);

const DynamicProfitCalculator = dynamic(
  () =>
    import("@/components/landing/landing-profit-calculator").then(
      (m) => m.LandingProfitCalculator
    ),
  {
    loading: () => (
      <SectionFallback id="kalkulator" title="Hitung untung bersih usahamu sendiri" />
    ),
  }
);

const DynamicReportSection = dynamic(
  () =>
    import("@/components/landing/landing-report-section").then(
      (m) => m.LandingReportSection
    ),
  {
    loading: () => (
      <SectionFallback id="laporan" title="Laporan siap cetak kapan kamu butuh" />
    ),
  }
);

const DynamicIdempotencyDemo = dynamic(
  () =>
    import("@/components/landing/landing-idempotency-demo").then(
      (m) => m.LandingIdempotencyDemo
    ),
  {
    loading: () => (
      <SectionFallback id="aman" title="Tetap satu transaksi saat sinyal putus-nyambung" />
    ),
  }
);

const DynamicRolesSection = dynamic(
  () =>
    import("@/components/landing/landing-roles-section").then(
      (m) => m.LandingRolesSection
    ),
  {
    loading: () => (
      <SectionFallback id="peran" title="Atur siapa boleh apa di toko kamu" />
    ),
  }
);

const DynamicLoyaltyDebt = dynamic(
  () =>
    import("@/components/landing/landing-loyalty-debt").then(
      (m) => m.LandingLoyaltyDebt
    ),
  {
    loading: () => (
      <SectionFallback id="pelanggan" title="Poin pelanggan dan buku bon dalam satu tempat" />
    ),
  }
);

const DynamicStepsSection = dynamic(
  () =>
    import("@/components/landing/landing-steps-section").then(
      (m) => m.LandingStepsSection
    ),
  {
    loading: () => (
      <SectionFallback id="mulai" title="Mulai dalam tiga langkah" />
    ),
  }
);

const DynamicClosingReceipt = dynamic(
  () =>
    import("@/components/landing/landing-closing-receipt").then(
      (m) => m.LandingClosingReceipt
    ),
  {
    loading: () => (
      <SectionFallback id="penutup" title="Tutup kas hari ini dengan angka yang jelas" />
    ),
  }
);

export function LandingBelowFold() {
  return (
    <>
      <LandingErrorBoundary
        fallback={<SectionFallback id="sorotan" title="Sorotan sekilas" />}
      >
        <DynamicHighlightsBento />
      </LandingErrorBoundary>

      <LandingErrorBoundary
        fallback={
          <SectionFallback
            id="sehari"
            title="Sehari di kedaimu, dari buka toko sampai tutup kas"
          />
        }
      >
        <DynamicDayStory />
      </LandingErrorBoundary>

      <LandingErrorBoundary
        fallback={
          <SectionFallback
            id="kalkulator"
            title="Hitung untung bersih usahamu sendiri"
          />
        }
      >
        <DynamicProfitCalculator />
      </LandingErrorBoundary>

      <LandingErrorBoundary
        fallback={
          <SectionFallback
            id="laporan"
            title="Laporan siap cetak kapan kamu butuh"
          />
        }
      >
        <DynamicReportSection />
      </LandingErrorBoundary>

      <LandingErrorBoundary
        fallback={
          <SectionFallback
            id="aman"
            title="Tetap satu transaksi saat sinyal putus-nyambung"
          />
        }
      >
        <DynamicIdempotencyDemo />
      </LandingErrorBoundary>

      <LandingErrorBoundary
        fallback={
          <SectionFallback
            id="peran"
            title="Atur siapa boleh apa di toko kamu"
          />
        }
      >
        <DynamicRolesSection />
      </LandingErrorBoundary>

      <LandingErrorBoundary
        fallback={
          <SectionFallback
            id="pelanggan"
            title="Poin pelanggan dan buku bon dalam satu tempat"
          />
        }
      >
        <DynamicLoyaltyDebt />
      </LandingErrorBoundary>

      <LandingErrorBoundary
        fallback={
          <SectionFallback id="mulai" title="Mulai dalam tiga langkah" />
        }
      >
        <DynamicStepsSection />
      </LandingErrorBoundary>
    </>
  );
}

export function LandingClosingFold() {
  return (
    <LandingErrorBoundary
      fallback={
        <SectionFallback
          id="penutup"
          title="Tutup kas hari ini dengan angka yang jelas"
        />
      }
    >
      <DynamicClosingReceipt />
    </LandingErrorBoundary>
  );
}
