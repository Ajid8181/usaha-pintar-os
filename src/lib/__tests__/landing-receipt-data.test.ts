import { describe, expect, it } from "vitest";
import {
  BUSINESS_PRESETS,
  addMenuItemToReceipt,
  computeNetProfit,
  createInitialReceiptState,
  formatReceiptCode,
  formatReceiptDateID,
  formatRupiahInt,
  getLowStockAlerts,
  resetReceiptState,
  switchBusinessPreset,
} from "@/lib/landing-receipt-data";

describe("landing-receipt-data", () => {
  it("menghitung angka awal kedai kopi dengan integer rupiah", () => {
    const state = createInitialReceiptState("coffee");
    expect(state.sales).toBe(1_250_000);
    expect(state.cogs).toBe(480_000);
    expect(state.operatingCost).toBe(210_000);
    expect(computeNetProfit(state.sales, state.cogs, state.operatingCost)).toBe(560_000);
    expect(getLowStockAlerts(state)).toHaveLength(0);
  });

  it("mengurangi stok susu dan memunculkan peringatan tepat pada tap ketiga es kopi susu", () => {
    let state = createInitialReceiptState("coffee");

    state = addMenuItemToReceipt(state, "es-kopi-susu");
    expect(state.stock.susu).toBe(480);
    expect(state.stock.kopi).toBe(482);
    expect(getLowStockAlerts(state)).toHaveLength(0);
    expect(state.sales).toBe(1_268_000);
    expect(state.cogs).toBe(487_000);
    expect(state.operatingCost).toBe(210_000);
    expect(computeNetProfit(state.sales, state.cogs, state.operatingCost)).toBe(571_000);

    state = addMenuItemToReceipt(state, "es-kopi-susu");
    expect(state.stock.susu).toBe(360);
    expect(getLowStockAlerts(state)).toHaveLength(0);

    state = addMenuItemToReceipt(state, "es-kopi-susu");
    expect(state.stock.susu).toBe(240);
    expect(state.lastAlertId).toBe("susu");
    const alerts = getLowStockAlerts(state);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.ingredientId).toBe("susu");
    expect(alerts[0]?.remaining).toBe(240);
    expect(computeNetProfit(state.sales, state.cogs, state.operatingCost)).toBe(593_000);
  });

  it("mencegah stok menjadi negatif saat bahan habis", () => {
    let state = createInitialReceiptState("coffee");
    for (let i = 0; i < 6; i++) {
      state = addMenuItemToReceipt(state, "es-kopi-susu");
    }
    expect(state.stock.susu).toBe(0);
    expect(state.tapCount).toBe(5);
    expect(state.lastError).toBeTruthy();
  });

  it("menjaga biaya operasional tetap saat menu non-resep ditambah", () => {
    let state = createInitialReceiptState("coffee");
    state = addMenuItemToReceipt(state, "roti-bakar");
    expect(state.operatingCost).toBe(BUSINESS_PRESETS.coffee.fixedOperatingCost);
    expect(state.sales).toBe(1_262_000);
    expect(state.cogs).toBe(485_000);
    expect(state.stock.susu).toBe(600);
    expect(state.stock.kopi).toBe(500);
  });

  it("mengganti jenis usaha dan mereset angka serta stok ke kondisi awal", () => {
    let state = createInitialReceiptState("coffee");
    state = addMenuItemToReceipt(state, "es-kopi-susu");
    expect(state.lines).toHaveLength(1);

    const warung = switchBusinessPreset("warung");
    expect(warung.presetId).toBe("warung");
    expect(warung.lines).toHaveLength(0);
    expect(warung.sales).toBe(980_000);
    expect(warung.cogs).toBe(710_000);
    expect(warung.operatingCost).toBe(95_000);
    expect(computeNetProfit(warung.sales, warung.cogs, warung.operatingCost)).toBe(175_000);
    expect(warung.stock.telur).toBe(12);

    const toko = switchBusinessPreset("toko");
    expect(toko.sales).toBe(1_640_000);
    expect(computeNetProfit(toko.sales, toko.cogs, toko.operatingCost)).toBe(220_000);
    const tokoAfter3Oil = addMenuItemToReceipt(
      addMenuItemToReceipt(addMenuItemToReceipt(toko, "minyak-1l"), "minyak-1l"),
      "minyak-1l"
    );
    expect(tokoAfter3Oil.stock.minyak).toBe(3);
    expect(getLowStockAlerts(tokoAfter3Oil)[0]?.ingredientId).toBe("minyak");

    const reset = resetReceiptState("coffee");
    expect(reset.sales).toBe(1_250_000);
    expect(reset.lines).toHaveLength(0);
    expect(reset.stock.susu).toBe(600);
  });

  it("memformat integer rupiah termasuk nilai rugi negatif", () => {
    expect(formatRupiahInt(560_000)).toBe("Rp560.000");
    expect(formatRupiahInt(-125_000)).toBe("-Rp125.000");
    expect(formatRupiahInt(0)).toBe("Rp0");
  });

  it("memformat kode dan tanggal struk secara dinamis sesuai tahun berjalan", () => {
    expect(formatReceiptCode(2027, "0148")).toBe("SIM-2027-0148");
    const sample = new Date("2027-01-05T03:00:00.000Z");
    const formatted = formatReceiptDateID(sample);
    expect(formatted).toContain("2027");
    expect(formatted).toContain("05");
  });
});
