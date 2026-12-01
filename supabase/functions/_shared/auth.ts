// Autenticação e autorização comuns às edge functions (GED-NSQ-002/003/007).
// Regra: nunca confiar em organização/usuário vindos do body; derivar do JWT + banco.
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function adminClient(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

export interface Caller {
  userId: string;
  orgId: string | null;
  isSuperAdmin: boolean;
  /** org_admin da organização do próprio perfil (papel amarrado à org). */
  isOrgAdmin: boolean;
}

/** Valida o JWT do chamador e carrega organização e papéis. Lança HttpError(401). */
export async function requireCaller(req: Request, admin: SupabaseClient): Promise<Caller> {
  const header = req.headers.get("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HttpError(401, "Não autenticado.");

  const { data: { user }, error } = await admin.auth.getUser(token);
  if (error || !user) throw new HttpError(401, "Sessão inválida ou expirada.");

  const { data: profile } = await admin
    .from("profiles")
    .select("organization_id, is_active")
    .eq("id", user.id)
    .maybeSingle();
  if (profile && profile.is_active === false) throw new HttpError(403, "Usuário inativo.");

  const orgId: string | null = profile?.organization_id ?? null;
  const { data: roles } = await admin
    .from("user_roles")
    .select("role, organization_id")
    .eq("user_id", user.id);

  const isSuperAdmin = (roles ?? []).some((r) => r.role === "super_admin");
  const isOrgAdmin = !!orgId &&
    (roles ?? []).some((r) => r.role === "org_admin" && r.organization_id === orgId);

  return { userId: user.id, orgId, isSuperAdmin, isOrgAdmin };
}

/** Erro genérico ao cliente; detalhe só no log do servidor. */
export function handleError(e: unknown, context: string): Response {
  if (e instanceof HttpError) return json({ error: e.message }, e.status);
  console.error(`${context}:`, e);
  return json({ error: "Erro interno. Tente novamente em alguns minutos." }, 500);
}
