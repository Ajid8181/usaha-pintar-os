"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Maximize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";

const CHAPTERS = [
  { id: 0, time: 0, label: "01", title: "Kasir dan kembalian", desc: "Pilih barang, nominal cepat, kembalian langsung tampil" },
  { id: 1, time: 6, label: "02", title: "Resep dan stok bahan", desc: "Stok bahan baku berkurang sesuai takaran resep" },
  { id: 2, time: 12, label: "03", title: "Struk 58mm dan WhatsApp", desc: "Cetak thermal atau kirim ringkasan ke pelanggan" },
  { id: 3, time: 18, label: "04", title: "Untung bersih", desc: "Pisah biaya operasional dari pembelian persediaan" },
];

const SIM_PRODUCTS = [
  {
    id: "kopi",
    name: "Kopi Susu Bold",
    unit: "Cup · Large",
    price: 18000,
    note: "Resep aktif",
    warn: false,
    recipe: [
      { label: "Susu UHT", qty: 100, unit: "ml" },
      { label: "Biji Kopi", qty: 18, unit: "g" },
      { label: "Cup 14oz", qty: 1, unit: "pcs" },
    ],
  },
  {
    id: "croissant",
    name: "Croissant Mentega",
    unit: "Pcs",
    price: 16000,
    note: "Stok 14",
    warn: false,
    recipe: [],
  },
  {
    id: "esteh",
    name: "Es Teh Lemon",
    unit: "Cup",
    price: 10000,
    note: "Stok 32",
    warn: false,
    recipe: [],
  },
  {
    id: "matcha",
    name: "Matcha Latte",
    unit: "Cup",
    price: 22000,
    note: "Sisa 4",
    warn: true,
    recipe: [
      { label: "Susu UHT", qty: 120, unit: "ml" },
      { label: "Cup 14oz", qty: 1, unit: "pcs" },
    ],
  },
];

function fmtRp(n: number) {
  return "Rp" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function fmtSec(s: number) {
  const safe = Math.max(0, Math.floor(s));
  const m = Math.floor(safe / 60);
  const sec = safe % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export function LandingDemoSection() {
  const [mode, setMode] = useState<"video" | "sim">("video");

  // Video state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(24);
  const [speed, setSpeed] = useState<1 | 1.5>(1);

  // Mini POS simulator state
  const [cart, setCart] = useState<Record<string, number>>({ kopi: 1, croissant: 1 });
  const [cash, setCash] = useState<number>(50000);
  const [simPaid, setSimPaid] = useState(false);

  const activeChapter = Math.min(3, Math.floor(currentTime / 6));

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, [speed]);

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) {
      if (v.ended) v.currentTime = 0;
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  }

  function seekTo(sec: number) {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = sec;
    setCurrentTime(sec);
    if (v.paused) {
      void v.play();
      setPlaying(true);
    }
  }

  function restartVideo() {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    setCurrentTime(0);
    void v.play();
    setPlaying(true);
  }

  function toggleFullscreen() {
    const el = frameRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (el.requestFullscreen) {
      void el.requestFullscreen();
    }
  }

  const cartEntries = SIM_PRODUCTS.filter((p) => (cart[p.id] ?? 0) > 0).map((p) => ({
    product: p,
    qty: cart[p.id] ?? 0,
  }));
  const subtotal = cartEntries.reduce((sum, e) => sum + e.product.price * e.qty, 0);
  const quickAmounts = [subtotal, 20000, 50000, 100000].filter(
    (amt, i, arr) => amt >= subtotal && amt > 0 && arr.indexOf(amt) === i
  );
  const effectiveCash = cash >= subtotal ? cash : quickAmounts[0] ?? subtotal;
  const change = Math.max(0, effectiveCash - subtotal);

  const bomUsage = new Map<string, { qty: number; unit: string }>();
  for (const entry of cartEntries) {
    for (const r of entry.product.recipe) {
      const prev = bomUsage.get(r.label) ?? { qty: 0, unit: r.unit };
      bomUsage.set(r.label, { qty: prev.qty + r.qty * entry.qty, unit: r.unit });
    }
  }

  function changeQty(id: string, delta: number) {
    setSimPaid(false);
    setCart((prev) => {
      const nextQty = Math.max(0, (prev[id] ?? 0) + delta);
      const next = { ...prev };
      if (nextQty === 0) delete next[id];
      else next[id] = nextQty;
      return next;
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b lp-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="font-mono text-[12px] lp-muted">Demo produk</p>
          <h2 className="text-balance text-[28px] font-medium leading-[1.15] tracking-[-0.02em] lp-ink sm:text-[36px]">
            Satu alur dari meja kasir ke laporan harian
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Pilih mode demo"
          className="lp-raised inline-flex w-fit shrink-0 rounded-[8px] p-1 text-[13px]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "video"}
            onClick={() => setMode("video")}
            className={`rounded-[6px] px-3.5 py-1.5 transition-colors duration-150 cursor-pointer ${
              mode === "video" ? "lp-panel lp-ink font-medium" : "lp-muted hover:opacity-80"
            }`}
          >
            Video demo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "sim"}
            onClick={() => setMode("sim")}
            className={`rounded-[6px] px-3.5 py-1.5 transition-colors duration-150 cursor-pointer ${
              mode === "sim" ? "lp-panel lp-ink font-medium" : "lp-muted hover:opacity-80"
            }`}
          >
            Simulasi kasir
          </button>
        </div>
      </div>

      {mode === "video" ? (
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Clean video frame (no fake traffic lights) */}
          <div ref={frameRef} className="lp-panel overflow-hidden rounded-[16px] lg:col-span-8">
            <div
              className="relative aspect-video w-full cursor-pointer bg-[#141413]"
              onClick={togglePlay}
            >
              <video
                ref={videoRef}
                src="/videos/demo-usaha-pintar.mp4"
                poster="/videos/demo-poster.png"
                playsInline
                muted
                preload="metadata"
                aria-label="Video demo alur Usaha Pintar OS dari kasir sampai laporan untung bersih"
                className="h-full w-full object-cover"
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => {
                  if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
                    setDuration(e.currentTarget.duration);
                  }
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
              />

              {!playing && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-[2px]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePlay();
                    }}
                    aria-label="Putar video demo"
                    className="inline-flex h-12 items-center gap-2.5 rounded-[8px] border border-white/25 bg-[#141413]/90 px-5 text-[14px] font-medium text-[#efe9de] transition-colors duration-150 hover:bg-[#141413] cursor-pointer"
                  >
                    <Play className="h-4 w-4 stroke-[1.5] fill-current" aria-hidden="true" />
                    <span>
                      {currentTime > 0.5 && currentTime < duration - 0.5
                        ? "Lanjutkan video"
                        : "Putar demo (24 detik)"}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Minimal hairline control bar */}
            <div className="space-y-3 border-t lp-border px-4 py-3">
              <div
                role="slider"
                tabIndex={0}
                aria-label="Posisi waktu video demo"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(currentTime)}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                  seekTo(pct * duration);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") seekTo(Math.min(duration, currentTime + 3));
                  if (e.key === "ArrowLeft") seekTo(Math.max(0, currentTime - 3));
                  if (e.key === " ") {
                    e.preventDefault();
                    togglePlay();
                  }
                }}
                className="relative h-1.5 w-full cursor-pointer rounded-[4px]"
                style={{ backgroundColor: "var(--lp-hairline-strong)" }}
              >
                <div
                  className="h-full rounded-[4px]"
                  style={{
                    width: `${Math.min(100, (currentTime / Math.max(1, duration)) * 100)}%`,
                    backgroundColor: "var(--lp-accent)",
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-[12px]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? "Jeda video" : "Putar video"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] lp-raised lp-ink transition-colors duration-150 hover:opacity-80 cursor-pointer"
                  >
                    {playing ? (
                      <Pause className="h-3.5 w-3.5 stroke-[1.5]" />
                    ) : (
                      <Play className="ml-0.5 h-3.5 w-3.5 stroke-[1.5]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={restartVideo}
                    aria-label="Ulangi video dari awal"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] lp-raised lp-ink transition-colors duration-150 hover:opacity-80 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 stroke-[1.5]" />
                  </button>
                  <span className="font-mono lp-muted tabular-nums">
                    {fmtSec(currentTime)} / {fmtSec(duration)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSpeed((s) => (s === 1 ? 1.5 : 1))}
                    className="h-8 rounded-[6px] lp-raised px-2.5 font-mono text-[12px] lp-ink transition-colors duration-150 hover:opacity-80 cursor-pointer"
                  >
                    {speed}×
                  </button>
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label="Layar penuh"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] lp-raised lp-ink transition-colors duration-150 hover:opacity-80 cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5 stroke-[1.5]" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Ruled chapter list alongside video */}
          <div className="divide-y lp-border border-y lp-border lg:col-span-4">
            {CHAPTERS.map((ch) => {
              const active = activeChapter === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => seekTo(ch.time)}
                  className={`flex w-full items-start gap-4 py-4 text-left transition-colors duration-150 cursor-pointer ${
                    active ? "lp-active-rule pl-4" : "pl-0 hover:opacity-80"
                  }`}
                >
                  <span
                    className={`mt-0.5 font-mono text-[12px] tabular-nums ${
                      active ? "lp-accent-ink font-medium" : "lp-muted"
                    }`}
                  >
                    {ch.label}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={`text-[15px] font-medium ${active ? "lp-ink" : "lp-ink-2"}`}>
                        {ch.title}
                      </span>
                      <span className="font-mono text-[12px] lp-muted tabular-nums">
                        {fmtSec(ch.time)}
                      </span>
                    </div>
                    <p className="text-[13px] leading-relaxed lp-muted">{ch.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Quiet Interactive Mini-POS Simulator */
        <div className="lp-panel rounded-[16px] p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b lp-border pb-4">
            <div>
              <p className="text-[15px] font-medium lp-ink">Simulasi kasir dan pengurangan bahan</p>
              <p className="mt-0.5 text-[13px] lp-muted">
                Ketuk produk, pilih nominal tunai, lalu periksa kembalian serta bahan resep yang terpakai
              </p>
            </div>
            <span className="font-mono text-[12px] lp-muted">Tidak menyimpan data</span>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            <div className="divide-y lp-border border-y lp-border lg:col-span-7">
              {SIM_PRODUCTS.map((p) => {
                const qty = cart[p.id] ?? 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => changeQty(p.id, 1)}
                    className={`flex w-full items-center justify-between gap-4 py-4 text-left transition-colors duration-150 hover:opacity-85 cursor-pointer ${
                      qty > 0 ? "lp-active-rule pl-4" : "pl-0"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium lp-ink">{p.name}</p>
                      <p className="mt-0.5 text-[13px] lp-muted">
                        {p.unit} ·{" "}
                        <span className={p.warn ? "lp-warning-ink" : ""}>
                          {qty > 0 ? `${qty} di keranjang` : p.note}
                        </span>
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[15px] font-medium tabular-nums lp-ink">
                      {fmtRp(p.price)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col justify-between gap-6 lp-raised rounded-[12px] p-5 lg:col-span-5">
              <div className="space-y-3">
                <p className="text-[13px] lp-muted">
                  Keranjang ({cartEntries.reduce((s, e) => s + e.qty, 0)} item)
                </p>

                {cartEntries.length === 0 ? (
                  <p className="py-6 text-[13px] lp-muted">
                    Pilih produk di sebelah kiri untuk mulai menghitung
                  </p>
                ) : (
                  <ul className="divide-y lp-border">
                    {cartEntries.map(({ product, qty }) => (
                      <li key={product.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                        <div className="min-w-0">
                          <p className="truncate font-medium lp-ink">{product.name}</p>
                          <p className="font-mono text-[12px] lp-muted tabular-nums">
                            {fmtRp(product.price * qty)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => changeQty(product.id, -1)}
                            aria-label={`Kurangi ${product.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-[6px] lp-panel lp-ink cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5 stroke-[1.5]" />
                          </button>
                          <span className="w-6 text-center font-mono text-[13px] tabular-nums lp-ink">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeQty(product.id, 1)}
                            aria-label={`Tambah ${product.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-[6px] lp-panel lp-ink cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5 stroke-[1.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => changeQty(product.id, -qty)}
                            aria-label={`Hapus ${product.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-[6px] lp-muted hover:opacity-75 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {bomUsage.size > 0 && (
                  <p className="border-t lp-border pt-3 font-mono text-[12px] lp-muted">
                    Bahan terpakai:{" "}
                    {Array.from(bomUsage.entries())
                      .map(([name, info]) => `${name} -${info.qty}${info.unit}`)
                      .join(", ")}
                  </p>
                )}
              </div>

              <div className="space-y-4 border-t lp-border pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-[13px] lp-muted">Total bayar</span>
                  <span className="font-mono text-[24px] leading-none font-medium tabular-nums lp-ink">
                    {fmtRp(subtotal)}
                  </span>
                </div>

                {quickAmounts.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {quickAmounts.map((amt) => {
                      const active = effectiveCash === amt;
                      return (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            setCash(amt);
                            setSimPaid(false);
                          }}
                          className={`rounded-[6px] border px-3 py-1.5 font-mono text-[12px] tabular-nums transition-colors duration-150 cursor-pointer ${
                            active
                              ? "lp-panel lp-border-strong lp-ink font-medium"
                              : "border-transparent lp-muted hover:opacity-80"
                          }`}
                        >
                          {amt === subtotal ? "Uang pas" : fmtRp(amt)}
                        </button>
                      );
                    })}
                  </div>
                )}

                {subtotal > 0 && (
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="lp-muted">Kembalian</span>
                    <span className="font-mono text-[15px] font-medium tabular-nums lp-accent-ink">
                      {fmtRp(change)}
                    </span>
                  </div>
                )}

                {simPaid ? (
                  <div className="flex items-center justify-between rounded-[8px] lp-panel px-4 py-2.5 text-[13px]">
                    <span className="flex items-center gap-2 lp-accent-ink font-medium">
                      <Check className="h-4 w-4 stroke-[1.5]" />
                      Struk simulasi siap dicetak
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSimPaid(false);
                        setCart({ kopi: 1, croissant: 1 });
                        setCash(50000);
                      }}
                      className="lp-muted underline cursor-pointer"
                    >
                      Ulangi
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={subtotal === 0}
                    onClick={() => setSimPaid(true)}
                    className="lp-btn-primary h-11 w-full text-[14px] cursor-pointer"
                  >
                    Simulasikan bayar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
