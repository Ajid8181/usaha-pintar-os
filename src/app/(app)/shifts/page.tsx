import { ShiftManager } from "@/components/shift-manager";
import { getActiveBusinessContext } from "@/lib/business-context";
import { createClient } from "@/lib/supabase/server";
import { getTimezoneDayRangeIso, toISODateString } from "@/lib/utils";

export default async function ShiftsPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const business = ctx.activeBusiness!;
  const timeZone = business.timezone || "Asia/Jakarta";
  const supabase = await createClient();

  const todayStr = toISODateString(new Date(), timeZone);
  const { startIso, endIso } = getTimezoneDayRangeIso(todayStr, todayStr, timeZone);

  const { data: todaySales } = await supabase
    .from("sales")
    .select("payment_method, total, status")
    .eq("business_id", business.id)
    .eq("status", "completed")
    .gte("sold_at", startIso)
    .lte("sold_at", endIso);

  let todayCashSales = 0;
  let todayNonCashSales = 0;
  let todaySalesCount = 0;

  for (const s of todaySales ?? []) {
    todaySalesCount += 1;
    const total = Number(s.total ?? 0);
    if (s.payment_method === "cash") {
      todayCashSales += total;
    } else {
      todayNonCashSales += total;
    }
  }

  return (
    <ShiftManager
      businessId={business.id}
      businessName={business.name}
      businessTimezone={timeZone}
      cashierName={ctx.profile?.full_name || ctx.user.email}
      todayCashSales={todayCashSales}
      todayNonCashSales={todayNonCashSales}
      todaySalesCount={todaySalesCount}
    />
  );
}
