import { AppShell } from "@/components/app-shell";
import { FeedbackProvider } from "@/components/ui/feedback-provider";
import { getActiveBusinessContext } from "@/lib/business-context";
import { createClient } from "@/lib/supabase/server";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });

  if (!ctx.activeBusiness || !ctx.role) {
    return null;
  }

  const supabase = await createClient();
  const { data: stockRows } = await supabase
    .from("products")
    .select("stock, min_stock")
    .eq("business_id", ctx.activeBusiness.id)
    .eq("is_active", true);

  const lowStockCount = (stockRows ?? []).filter(
    (p) => Number(p.stock) <= Number(p.min_stock)
  ).length;

  return (
    <FeedbackProvider>
      <AppShell
        userEmail={ctx.user.email}
        userName={ctx.profile?.full_name ?? ctx.user.email}
        userAvatarUrl={ctx.profile?.avatar_url ?? null}
        activeBusiness={ctx.activeBusiness}
        role={ctx.role}
        memberships={ctx.memberships}
        lowStockCount={lowStockCount}
      >
        {children}
      </AppShell>
    </FeedbackProvider>
  );
}
