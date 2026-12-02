import type { SupabaseClient } from '@supabase/supabase-js';

export interface AuditLogInput {
  branchName?: string;
  actorName: string;
  actorRole: string;
  action: string;
  entity: string;
  details?: string;
}

export async function recordAuditLog(
  supabase: SupabaseClient | null | undefined,
  entry: AuditLogInput
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('audit_logs').insert({
      branch_name: entry.branchName || 'Cabang Utama',
      actor_name: entry.actorName,
      actor_role: entry.actorRole,
      action: entry.action,
      entity: entry.entity,
      details: entry.details || null,
    });
  } catch {
    // Audit logging is non-blocking so POS operations never halt
  }
}
