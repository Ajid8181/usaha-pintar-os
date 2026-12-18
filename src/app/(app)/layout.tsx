import { AppShell } from "@/components/app-shell";
import { getActiveBusinessContext } from "@/lib/business-context";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });

  if (!ctx.activeBusiness || !ctx.role) {
    return null;
  }

  return (
    <AppShell
      userEmail={ctx.user.email}
      userName={ctx.profile?.full_name ?? ctx.user.email}
      activeBusiness={ctx.activeBusiness}
      role={ctx.role}
      memberships={ctx.memberships}
    >
      {children}
    </AppShell>
  );
}
