/**
 * Konfigurasi data simulasi dan fungsi murni kalkulasi struk landing page.
 * Seluruh nominal memakai integer rupiah agar bebas kesalahan pembulatan float.
 * Rumus untung mengikuti src/lib/finance.ts:
 *   labaKotor   = penjualan - hpp
 *   untungBersih = labaKotor - biayaOperasional
 */

export type BusinessPresetId = "coffee" | "warung" | "toko";

export interface StockIngredientConfig {
  id: string;
  label: string;
  unit: string;
  initial: number;
  minThreshold: number;
}

export interface ReceiptMenuItem {
  id: string;
  name: string;
  price: number;
  cost: number;
  recipe: Record<string, number>;
}

export interface BusinessPresetConfig {
  id: BusinessPresetId;
  tabLabel: string;
  receiptTitle: string;
  receiptSeq: string;
  initialSales: number;
  initialCogs: number;
  fixedOperatingCost: number;
  ingredients: StockIngredientConfig[];
  menu: ReceiptMenuItem[];
}

export interface ReceiptLineEntry {
  id: string;
  menuId: string;
  name: string;
  price: number;
  cost: number;
  qty: number;
}

export interface StockAlert {
  ingredientId: string;
  label: string;
  remaining: number;
  unit: string;
  minThreshold: number;
}

export interface ReceiptState {
  presetId: BusinessPresetId;
  sales: number;
  cogs: number;
  operatingCost: number;
  lines: ReceiptLineEntry[];
  stock: Record<string, number>;
  lastAddedMenuId: string | null;
  lastAlertId: string | null;
  lastError: string | null;
  tapCount: number;
}

export const LANDING_COPY_LIMITS = {
  maxReceiptLinesVisible: 6,
  simulatorNotice: "Data simulasi",
  resetLabel: "Ulang",
} as const;

export const BUSINESS_PRESETS: Record<BusinessPresetId, BusinessPresetConfig> = {
  coffee: {
    id: "coffee",
    tabLabel: "Kedai kopi",
    receiptTitle: "Kedai Kopi Nusantara",
    receiptSeq: "0148",
    initialSales: 1_250_000,
    initialCogs: 480_000,
    fixedOperatingCost: 210_000,
    ingredients: [
      { id: "susu", label: "Susu", unit: "ml", initial: 600, minThreshold: 250 },
      { id: "kopi", label: "Biji kopi", unit: "g", initial: 500, minThreshold: 150 },
    ],
    menu: [
      {
        id: "es-kopi-susu",
        name: "Es kopi susu",
        price: 18_000,
        cost: 7_000,
        recipe: { kopi: 18, susu: 120 },
      },
      {
        id: "americano",
        name: "Americano",
        price: 15_000,
        cost: 4_000,
        recipe: { kopi: 18 },
      },
      {
        id: "roti-bakar",
        name: "Roti bakar",
        price: 12_000,
        cost: 5_000,
        recipe: {},
      },
    ],
  },
  warung: {
    id: "warung",
    tabLabel: "Warung",
    receiptTitle: "Warung Mba Sari",
    receiptSeq: "0092",
    initialSales: 980_000,
    initialCogs: 710_000,
    fixedOperatingCost: 95_000,
    ingredients: [
      { id: "telur", label: "Telur", unit: "butir", initial: 12, minThreshold: 8 },
      { id: "beras", label: "Beras", unit: "g", initial: 5_000, minThreshold: 1_500 },
    ],
    menu: [
      {
        id: "nasi-bungkus",
        name: "Nasi bungkus",
        price: 15_000,
        cost: 10_000,
        recipe: { beras: 150, telur: 1 },
      },
      {
        id: "mie-telur",
        name: "Mie goreng telur",
        price: 12_000,
        cost: 7_500,
        recipe: { telur: 1 },
      },
      {
        id: "es-teh",
        name: "Es teh manis",
        price: 5_000,
        cost: 1_500,
        recipe: {},
      },
    ],
  },
  toko: {
    id: "toko",
    tabLabel: "Toko",
    receiptTitle: "Toko Harian Makmur",
    receiptSeq: "0211",
    initialSales: 1_640_000,
    initialCogs: 1_280_000,
    fixedOperatingCost: 140_000,
    ingredients: [
      { id: "minyak", label: "Minyak goreng", unit: "L", initial: 6, minThreshold: 4 },
      { id: "beras5", label: "Beras 5 kg", unit: "karung", initial: 8, minThreshold: 3 },
    ],
    menu: [
      {
        id: "beras-5kg",
        name: "Beras 5 kg",
        price: 72_000,
        cost: 62_000,
        recipe: { beras5: 1 },
      },
      {
        id: "minyak-1l",
        name: "Minyak goreng 1 L",
        price: 19_000,
        cost: 16_000,
        recipe: { minyak: 1 },
      },
      {
        id: "sabun-mandi",
        name: "Sabun mandi",
        price: 6_000,
        cost: 4_200,
        recipe: {},
      },
    ],
  },
};

export const BUSINESS_PRESET_ORDER: BusinessPresetId[] = ["coffee", "warung", "toko"];

export function computeNetProfit(
  sales: number,
  cogs: number,
  operatingCost: number
): number {
  const safeSales = Math.trunc(sales);
  const safeCogs = Math.trunc(cogs);
  const safeOp = Math.trunc(operatingCost);
  return safeSales - safeCogs - safeOp;
}

export function formatReceiptDateID(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function formatReceiptCode(year: number, seq: string): string {
  return `SIM-${year}-${seq}`;
}

export function formatRupiahInt(amount: number): string {
  const intVal = Math.trunc(Number.isFinite(amount) ? amount : 0);
  const abs = Math.abs(intVal);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return intVal < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

export function createInitialReceiptState(
  presetId: BusinessPresetId = "coffee"
): ReceiptState {
  const preset = BUSINESS_PRESETS[presetId];
  const stock: Record<string, number> = {};
  for (const ing of preset.ingredients) {
    stock[ing.id] = ing.initial;
  }
  return {
    presetId,
    sales: preset.initialSales,
    cogs: preset.initialCogs,
    operatingCost: preset.fixedOperatingCost,
    lines: [],
    stock,
    lastAddedMenuId: null,
    lastAlertId: null,
    lastError: null,
    tapCount: 0,
  };
}

export function resetReceiptState(presetId: BusinessPresetId): ReceiptState {
  return createInitialReceiptState(presetId);
}

export function switchBusinessPreset(nextPresetId: BusinessPresetId): ReceiptState {
  return createInitialReceiptState(nextPresetId);
}

export function getLowStockAlerts(state: ReceiptState): StockAlert[] {
  const preset = BUSINESS_PRESETS[state.presetId];
  const alerts: StockAlert[] = [];
  for (const ing of preset.ingredients) {
    const remaining = state.stock[ing.id] ?? 0;
    if (remaining <= ing.minThreshold) {
      alerts.push({
        ingredientId: ing.id,
        label: ing.label,
        remaining,
        unit: ing.unit,
        minThreshold: ing.minThreshold,
      });
    }
  }
  return alerts;
}

export function addMenuItemToReceipt(
  state: ReceiptState,
  menuId: string
): ReceiptState {
  const preset = BUSINESS_PRESETS[state.presetId];
  const item = preset.menu.find((m) => m.id === menuId);
  if (!item) return state;

  // Pastikan stok bahan cukup sebelum memotong (tidak boleh negatif).
  for (const [ingId, needed] of Object.entries(item.recipe)) {
    const current = state.stock[ingId] ?? 0;
    if (current < needed) {
      const ingMeta = preset.ingredients.find((i) => i.id === ingId);
      const label = ingMeta?.label ?? ingId;
      return {
        ...state,
        lastError: `Stok ${label.toLowerCase()} tidak cukup untuk ${item.name.toLowerCase()}`,
        lastAlertId: ingId,
      };
    }
  }

  const nextStock: Record<string, number> = { ...state.stock };
  let triggeredAlertId: string | null = null;
  for (const [ingId, needed] of Object.entries(item.recipe)) {
    const prev = nextStock[ingId] ?? 0;
    const updated = Math.max(0, prev - needed);
    nextStock[ingId] = updated;
    const ingMeta = preset.ingredients.find((i) => i.id === ingId);
    if (ingMeta && updated <= ingMeta.minThreshold) {
      triggeredAlertId = ingId;
    }
  }

  const existingIdx = state.lines.findIndex((l) => l.menuId === menuId);
  let nextLines: ReceiptLineEntry[];
  if (existingIdx >= 0) {
    nextLines = state.lines.map((line, idx) =>
      idx === existingIdx ? { ...line, qty: line.qty + 1 } : line
    );
  } else {
    nextLines = [
      ...state.lines,
      {
        id: `${state.presetId}-${menuId}-${state.tapCount + 1}`,
        menuId: item.id,
        name: item.name,
        price: item.price,
        cost: item.cost,
        qty: 1,
      },
    ];
  }

  return {
    ...state,
    sales: state.sales + item.price,
    cogs: state.cogs + item.cost,
    lines: nextLines,
    stock: nextStock,
    lastAddedMenuId: menuId,
    lastAlertId: triggeredAlertId,
    lastError: null,
    tapCount: state.tapCount + 1,
  };
}

export const CALCULATOR_DEFAULTS = {
  revenue: 1_250_000,
  cogs: 480_000,
  operating: 210_000,
  maxRevenue: 10_000_000,
  maxCogs: 8_000_000,
  maxOperating: 5_000_000,
  step: 10_000,
} as const;
