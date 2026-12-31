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
    | "sale.large_discount"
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
 * Audit log writer routed through the SECURITY DEFINER RPC `record_audit_log`
 * so direct table INSERT permissions can remain revoked from authenticated users.
 */
export async function recordAuditLog(
  supabase: SupabaseClient,
  input: AuditLogInput
): Promise<void> {
  try {
    const { error } = await supabase.rpc("record_audit_log", {
      p_business_id: input.businessId,
      p_action: input.action,
      p_entity_type: input.entityType,
      p_entity_id: input.entityId ?? null,
      p_metadata: input.metadata ?? {},
    });
    if (error) {
      console.warn("[audit] rpc skipped:", error.message);
    }
  } catch (err) {
    console.warn("[audit] skipped:", err instanceof Error ? err.message : String(err));
  }
}
