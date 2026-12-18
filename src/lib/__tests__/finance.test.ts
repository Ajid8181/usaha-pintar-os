import { describe, expect, it } from "vitest";
import {
  aggregateExpensesByCategory,
  aggregateProductPerformance,
  calculateProfitMetrics,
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
    const expenses = [{ amount: 15000 }, { amount: 5000 }];

    const m = calculateProfitMetrics(sales, expenses);
    expect(m.grossRevenue).toBe(100000);
    expect(m.totalDiscounts).toBe(10000);
    expect(m.netRevenue).toBe(90000);
    expect(m.totalCogs).toBe(50000);
    expect(m.grossProfit).toBe(40000);
    expect(m.totalExpenses).toBe(20000);
    expect(m.netProfit).toBe(20000);
    expect(m.completedSalesCount).toBe(1);
    expect(m.averageOrderValue).toBe(90000);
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
