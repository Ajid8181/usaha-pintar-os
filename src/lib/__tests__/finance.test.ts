import { describe, expect, it } from "vitest";
import {
  aggregateExpensesByCategory,
  aggregateProductPerformance,
  allocateSaleDiscountsToItems,
  calculateProfitMetrics,
  isInventoryPurchaseExpense,
} from "@/lib/finance";

describe("Financial & Profit Calculations", () => {
  it("calculates gross/net revenue, COGS, gross profit, and net profit excluding voided sales", () => {
    const sales = [
      {
        status: "completed" as const,
        subtotal: 100000,
        discount: 10000,
        total: 90000,
        total_cost: 50000,
        profit: 40000,
      },
      {
        status: "voided" as const,
        subtotal: 200000,
        discount: 0,
        total: 200000,
        total_cost: 100000,
        profit: 100000,
      },
    ];
    const expenses = [
      { category: "Listrik, Air & Internet", amount: 15000 },
      { category: "Operasional & Kemasan", amount: 5000 },
    ];

    const m = calculateProfitMetrics(sales, expenses);
    expect(m.grossRevenue).toBe(100000);
    expect(m.totalDiscounts).toBe(10000);
    expect(m.netRevenue).toBe(90000);
    expect(m.totalCogs).toBe(50000);
    expect(m.grossProfit).toBe(40000);
    expect(m.totalExpenses).toBe(20000);
    expect(m.totalInventoryPurchases).toBe(0);
    expect(m.totalCashOut).toBe(20000);
    expect(m.netProfit).toBe(20000);
    expect(m.completedSalesCount).toBe(1);
    expect(m.averageOrderValue).toBe(90000);
  });

  it("separates inventory purchases from operating expenses to prevent double-counting with COGS", () => {
    const sales = [
      {
        status: "completed" as const,
        subtotal: 300000,
        discount: 0,
        total: 300000,
        total_cost: 120000,
        profit: 180000,
      },
    ];

    // Base net profit with no expenses = 180.000
    const base = calculateProfitMetrics(sales, []);
    expect(base.netProfit).toBe(180000);

    // Record stock purchase Rp100.000 (explicit flag) -> Net Profit unchanged!
    const withStockPurchase = calculateProfitMetrics(sales, [
      { category: "Bahan Baku & Stok", amount: 100000, is_inventory_purchase: true },
    ]);
    expect(withStockPurchase.netProfit).toBe(180000);
    expect(withStockPurchase.totalExpenses).toBe(0);
    expect(withStockPurchase.totalInventoryPurchases).toBe(100000);
    expect(withStockPurchase.totalCashOut).toBe(100000);

    // Legacy row without boolean flag but category "Bahan Baku & Stok" -> treated as inventory purchase
    expect(isInventoryPurchaseExpense({ category: "Bahan Baku & Stok" })).toBe(true);
    const withLegacyStock = calculateProfitMetrics(sales, [
      { category: "Bahan Baku & Stok", amount: 100000 },
    ]);
    expect(withLegacyStock.netProfit).toBe(180000);
    expect(withLegacyStock.totalInventoryPurchases).toBe(100000);

    // Record electricity expense Rp100.000 -> Net Profit decreases by Rp100.000!
    const withElectricity = calculateProfitMetrics(sales, [
      { category: "Bahan Baku & Stok", amount: 100000, is_inventory_purchase: true },
      { category: "Listrik, Air & Internet", amount: 100000, is_inventory_purchase: false },
    ]);
    expect(withElectricity.netProfit).toBe(80000);
    expect(withElectricity.totalExpenses).toBe(100000);
    expect(withElectricity.totalInventoryPurchases).toBe(100000);
    expect(withElectricity.totalCashOut).toBe(200000);
  });

  it("reconciles Analytics totals with Reports using snapshot prices/costs and proportional discount allocation", () => {
    const sales = [
      {
        id: "sale-1",
        status: "completed" as const,
        subtotal: 100000, // 2x Kopi Susu (36k) + 4x Es Teh (64k)
        discount: 10000,
        total: 90000,
        total_cost: 40000, // 2x 8000 (16k) + 4x 6000 (24k)
        profit: 50000,
      },
      {
        id: "sale-2",
        status: "voided" as const,
        subtotal: 50000,
        discount: 0,
        total: 50000,
        total_cost: 20000,
        profit: 30000,
      },
    ];

    // Snapshot items stored at transaction time (invariant even if product catalog prices change later)
    const rawItems = [
      {
        sale_id: "sale-1",
        product_name: "Kopi Susu Bold",
        quantity: 2,
        unit_price: 18000,
        unit_cost: 8000,
        subtotal: 36000,
        profit: 20000,
      },
      {
        sale_id: "sale-1",
        product_name: "Es Teh",
        quantity: 4,
        unit_price: 16000,
        unit_cost: 6000,
        subtotal: 64000,
        profit: 40000,
      },
      {
        // From voided sale — MUST be excluded
        sale_id: "sale-2",
        product_name: "Kopi Susu Bold",
        quantity: 2,
        unit_price: 25000,
        unit_cost: 10000,
        subtotal: 50000,
        profit: 30000,
      },
    ];

    const report = calculateProfitMetrics(sales, []);
    const reconciled = allocateSaleDiscountsToItems(rawItems, sales);
    const analytics = aggregateProductPerformance(reconciled);

    const sumRevenue = analytics.reduce((s, p) => s + p.revenue, 0);
    const sumCost = analytics.reduce((s, p) => s + p.cost, 0);
    const sumProfit = analytics.reduce((s, p) => s + p.profit, 0);

    // Analytics totals MUST equal Report totals exactly
    expect(sumRevenue).toBe(report.netRevenue);
    expect(sumCost).toBe(report.totalCogs);
    expect(sumProfit).toBe(report.grossProfit);

    // Check proportional discount allocation: 36% of 10k = 3600, 64% of 10k = 6400
    const kopi = analytics.find((p) => p.productName === "Kopi Susu Bold")!;
    expect(kopi.quantitySold).toBe(2);
    expect(kopi.grossRevenue).toBe(36000);
    expect(kopi.discountAllocated).toBe(3600);
    expect(kopi.revenue).toBe(32400);
    expect(kopi.cost).toBe(16000);
    expect(kopi.profit).toBe(16400);
  });

  it("aggregates product performance sorted by profit descending", () => {
    const perf = aggregateProductPerformance([
      { product_name: "Es Teh", quantity: 10, subtotal: 50000, unit_cost: 2000, profit: 30000 },
      { product_name: "Kopi Susu", quantity: 5, subtotal: 100000, unit_cost: 8000, profit: 60000 },
      { product_name: "Es Teh", quantity: 5, subtotal: 25000, unit_cost: 2000, profit: 15000 },
    ]);

    expect(perf[0].productName).toBe("Kopi Susu");
    expect(perf[0].profit).toBe(60000);
    expect(perf[1].productName).toBe("Es Teh");
    expect(perf[1].quantitySold).toBe(15);
    expect(perf[1].profit).toBe(45000);
  });

  it("aggregates expense breakdown with percentages", () => {
    const breakdown = aggregateExpensesByCategory([
      { category: "Sewa", amount: 750000 },
      { category: "Listrik", amount: 250000 },
    ]);
    expect(breakdown[0].category).toBe("Sewa");
    expect(breakdown[0].percentage).toBeCloseTo(75);
    expect(breakdown[1].percentage).toBeCloseTo(25);
  });
});
