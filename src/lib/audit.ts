import type { SupabaseClient } from "@supabase/supabase-js";

export interface AuditLogInput {
  businessId: string;
  actorId: string;
  action:
    | "business.update"
    | "business.delete"
    | "business.ownership_transfer"
    | "product.price_change"
    | "product.delete"
    | "sale.void"
    | "expense.update"
    | "expense.delete"
    | "customer.debt_add"
    | "customer.debt_payment"
    | "customer.delete"
    | "member.invite"
    | "member.invite_revoke"
    | "member.invite_accept"
    | "member.role_change"
    | "member.remove"
    | "data.export"
    | "data.restore";
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Best-effort audit log writer. Never breaks the main transaction if the
 * audit_logs migration has not yet been applied in an environment.
 */
export async function recordAuditLog(
  supabase: SupabaseClient,
  input: AuditLogInput
): Promise<void> {
  try {
    await supabase.from("audit_logs").insert({
      business_id: input.businessId,
      actor_id: input.actorId,
      action: input.action,
      entity_type: input.entityType,
      entity_id: input.entityId ?? null,
      metadata: input.metadata ?? {},
    });
  } catch (err) {
    console.warn("[audit] skipped:", err instanceof Error ? err.message : String(err));
  }
}
