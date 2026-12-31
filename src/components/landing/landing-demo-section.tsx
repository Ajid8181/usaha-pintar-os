"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Maximize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShoppingCart,
  Trash2,
  Video,
} from "lucide-react";

const CHAPTERS = [
  { id: 0, time: 0, label: "01", title: "Kasir & Kembalian", desc: "Pilih produk, nominal cepat, kembalian otomatis." },
  { id: 1, time: 6, label: "02", title: "Resep & Stok Bahan", desc: "Bahan baku terpotong otomatis, HPP ikut akurat." },
  { id: 2, time: 12, label: "03", title: "Struk 58mm & WA", desc: "Cetak thermal atau kirim struk digital instan." },
  { id: 3, time: 18, label: "04", title: "Untung Bersih", desc: "Pisah biaya operasional dari pembelian stok." },
];

const SIM_PRODUCTS = [
  {
    id: "kopi",
    code: "KS",
    name: "Kopi Susu Bold",
    price: 18000,
    tag: "Resep aktif",
    recipe: [
      { label: "Susu UHT", qty: 100, unit: "ml" },
      { label: "Biji Kopi", qty: 18, unit: "g" },
      { label: "Cup 14oz", qty: 1, unit: "pcs" },
    ],
  },
  {
    id: "croissant",
    code: "CM",
    name: "Croissant Mentega",
    price: 16000,
    tag: "Stok 14",
    recipe: [],
  },
  {
    id: "esteh",
    code: "ET",
    name: "Es Teh Lemon",
    price: 10000,
    tag: "Stok 32",
    recipe: [],
  },
  {
    id: "matcha",
    code: "ML",
    name: "Matcha Latte",
    price: 22000,
    tag: "Sisa 4",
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

  // Video player state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(24);
  const [speed, setSpeed] = useState<1 | 1.5>(1);

  // Interactive Mini POS state
  const [cart, setCart] = useState<Record<string, number>>({ kopi: 1, croissant: 1 });
  const [cash, setCash] = useState<number>(50000);
  const [simPaid, setSimPaid] = useState(false);

  const activeChapter = Math.min(3, Math.floor(currentTime / 6));

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = speed;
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

  // Mini POS calculations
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
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] landing-accent-ink">
            Demo Produk
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">
            Lihat alurnya dalam 24 detik, atau coba langsung.
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Pilih mode demo"
          className="landing-surface-subtle inline-flex w-fit shrink-0 rounded-2xl p-1 text-xs font-semibold"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "video"}
            onClick={() => setMode("video")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition cursor-pointer ${
              mode === "video"
                ? "bg-emerald-500 text-emerald-950 shadow-xs"
                : "landing-muted hover:text-emerald-500"
            }`}
          >
            <Video className="h-3.5 w-3.5" aria-hidden="true" />
            Video Demo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "sim"}
            onClick={() => setMode("sim")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition cursor-pointer ${
              mode === "sim"
                ? "bg-emerald-500 text-emerald-950 shadow-xs"
                : "landing-muted hover:text-emerald-500"
            }`}
          >
            <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
            Simulasi Kasir
          </button>
        </div>
      </div>

      {mode === "video" ? (
        <div className="space-y-4">
          {/* Cinema Video Frame */}
          <div
            ref={frameRef}
            className="landing-surface overflow-hidden rounded-[26px] border shadow-2xl"
          >
            {/* Subtle Browser Chrome */}
            <div className="flex items-center justify-between border-b landing-hairline px-4 py-2.5 text-[11px]">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
              </div>
              <span className="font-mono landing-muted truncate px-2">
                usahapintaros.vercel.app · walkthrough.mp4
              </span>
              <span className="font-mono text-[10px] landing-accent-ink font-semibold shrink-0">
                HD 720p
              </span>
            </div>

            {/* Video Container */}
            <div
              className="relative aspect-video w-full bg-[#04120d] group cursor-pointer"
              onClick={togglePlay}
            >
              <video
                ref={videoRef}
                src="/videos/demo-usaha-pintar.mp4"
                poster="/videos/demo-poster.png"
                playsInline
                muted
                preload="metadata"
                aria-label="Video demo penggunaan Usaha Pintar OS dari kasir hingga laporan untung bersih"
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

              {/* Centered Play Overlay when paused */}
              {!playing && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#04120d]/42 transition">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePlay();
                    }}
                    aria-label="Putar video demo"
                    className="press-scale flex h-18 w-18 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-emerald-950 shadow-[0_0_50px_rgba(16,185,129,0.55)] cursor-pointer sm:h-20 sm:w-20"
                  >
                    <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" aria-hidden="true" />
                  </button>
                  <span className="mt-3.5 rounded-full border border-white/20 bg-[#04120d]/75 px-3.5 py-1 text-xs font-semibold text-emerald-50 backdrop-blur">
                    {currentTime > 0.5 && currentTime < duration - 0.5
                      ? "Lanjutkan Video Demo"
                      : "Putar Demo 24 Detik"}
                  </span>
                </div>
              )}
            </div>

            {/* Custom Controls Bar */}
            <div className="border-t landing-hairline px-4 py-3 space-y-2.5">
              {/* Scrubber with chapter ticks */}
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
                className="relative h-2 w-full cursor-pointer rounded-full bg-emerald-500/15"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300"
                  style={{ width: `${Math.min(100, (currentTime / Math.max(1, duration)) * 100)}%` }}
                />
                {[25, 50, 75].map((pct) => (
                  <span
                    key={pct}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 h-2 w-[2px] bg-[#04120d]/45"
                    style={{ left: `${pct}%` }}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? "Jeda video" : "Putar video"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg landing-surface-subtle hover:border-emerald-500/50 cursor-pointer"
                  >
                    {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={restartVideo}
                    aria-label="Ulangi video dari awal"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg landing-surface-subtle hover:border-emerald-500/50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono landing-muted tabular-nums">
                    {fmtSec(currentTime)} / {fmtSec(duration)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSpeed((s) => (s === 1 ? 1.5 : 1))}
                    className="rounded-lg landing-surface-subtle px-2.5 py-1 font-mono text-[11px] font-bold hover:border-emerald-500/50 cursor-pointer"
                  >
                    {speed}×
                  </button>
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label="Layar penuh"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg landing-surface-subtle hover:border-emerald-500/50 cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Clickable Chapter Selector */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {CHAPTERS.map((ch) => {
              const isCurrent = activeChapter === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => seekTo(ch.time)}
                  className={`press-scale rounded-2xl p-4 text-left transition cursor-pointer ${
                    isCurrent
                      ? "landing-surface border-emerald-500/55 ring-1 ring-emerald-500/30"
                      : "landing-surface-subtle hover:border-emerald-500/35"
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className={isCurrent ? "landing-accent-ink font-bold" : "landing-muted"}>
                      BAB {ch.label}
                    </span>
                    <span className="landing-muted">{fmtSec(ch.time)}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold">{ch.title}</p>
                  <p className="mt-1 text-xs leading-relaxed landing-muted">{ch.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Interactive Mini-POS Simulator */
        <div className="landing-surface rounded-[26px] p-5 sm:p-7 animate-pop-in">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b landing-hairline pb-3.5">
            <div>
              <p className="text-sm font-bold">Simulasi Kasir &amp; Pengurangan Bahan</p>
              <p className="text-xs landing-muted">
                Ketuk produk, pilih uang tunai, dan lihat kembalian serta pemakaian bahan secara langsung.
              </p>
            </div>
            <span className="rounded-full border border-amber-500/35 bg-amber-500/12 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-500">
              Mode simulasi · tidak menyimpan data
            </span>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Catalog */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              {SIM_PRODUCTS.map((p) => {
                const qty = cart[p.id] ?? 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => changeQty(p.id, 1)}
                    className={`press-scale flex flex-col justify-between rounded-2xl border p-4 text-left transition cursor-pointer ${
                      qty > 0
                        ? "border-emerald-500/60 bg-emerald-500/10"
                        : "landing-surface-subtle hover:border-emerald-500/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 font-mono text-xs font-extrabold landing-accent-ink">
                        {p.code}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          p.warn
                            ? "bg-amber-500/15 text-amber-500"
                            : "bg-emerald-500/12 landing-accent-ink"
                        }`}
                      >
                        {qty > 0 ? `${qty}× di keranjang` : p.tag}
                      </span>
                    </div>
                    <div className="mt-4">
                      <p className="text-sm font-bold">{p.name}</p>
                      <p className="mt-0.5 font-mono text-base font-extrabold landing-accent-ink">
                        {fmtRp(p.price)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Cart & Live BOM */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl landing-surface-subtle p-4 lg:col-span-5">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider landing-muted">
                  Keranjang ({cartEntries.reduce((s, e) => s + e.qty, 0)} item)
                </p>
                {cartEntries.length === 0 ? (
                  <p className="py-5 text-center text-xs landing-muted">
                    Belum ada produk dipilih. Ketuk kartu di samping.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {cartEntries.map(({ product, qty }) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between gap-2 rounded-xl landing-surface px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{product.name}</p>
                          <p className="font-mono landing-muted">{fmtRp(product.price * qty)}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => changeQty(product.id, -1)}
                            aria-label={`Kurangi ${product.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg landing-surface-subtle cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center font-mono font-bold">{qty}</span>
                          <button
                            type="button"
                            onClick={() => changeQty(product.id, 1)}
                            aria-label={`Tambah ${product.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg landing-surface-subtle cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => changeQty(product.id, -qty)}
                            aria-label={`Hapus ${product.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {bomUsage.size > 0 && (
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 text-[11px]">
                    <p className="font-bold landing-accent-ink">Bahan resep terpotong otomatis:</p>
                    <p className="mt-0.5 font-mono landing-muted">
                      {Array.from(bomUsage.entries())
                        .map(([name, info]) => `${name} -${info.qty}${info.unit}`)
                        .join(" · ")}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-3 border-t landing-hairline pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium landing-muted">Total Bayar</span>
                  <span className="font-mono text-2xl font-extrabold">{fmtRp(subtotal)}</span>
                </div>

                {quickAmounts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {quickAmounts.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setCash(amt);
                          setSimPaid(false);
                        }}
                        className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-bold transition cursor-pointer ${
                          effectiveCash === amt
                            ? "bg-amber-500 text-amber-950"
                            : "landing-surface hover:border-amber-500/40"
                        }`}
                      >
                        {amt === subtotal ? "Uang Pas" : fmtRp(amt)}
                      </button>
                    ))}
                  </div>
                )}

                {subtotal > 0 && (
                  <div className="flex items-center justify-between rounded-xl border border-amber-500/35 bg-amber-500/12 px-3 py-2 text-xs">
                    <span className="font-semibold text-amber-500">
                      Kembalian
                    </span>
                    <span className="font-mono text-base font-extrabold text-amber-500">
                      {fmtRp(change)}
                    </span>
                  </div>
                )}

                {simPaid ? (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold landing-accent-ink">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      Struk simulasi siap dicetak!
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSimPaid(false);
                        setCart({ kopi: 1, croissant: 1 });
                        setCash(50000);
                      }}
                      className="underline cursor-pointer"
                    >
                      Ulangi
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={subtotal === 0}
                    onClick={() => setSimPaid(true)}
                    className="btn-emerald-grad h-11 w-full rounded-xl text-sm cursor-pointer"
                  >
                    Simulasikan Bayar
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
