// Criação de usuário da organização pelo org_admin.
// GED-NSQ-003: valida o chamador ANTES de criar a conta; papel só "user" ou "org_admin";
// departamento, CNPJs e permissões conferidos contra a organização do chamador.
import { adminClient, corsHeaders, handleError, HttpError, json, requireCaller, UUID_RE } from "../_shared/auth.ts";

const ALLOWED_ROLES = new Set(["user", "org_admin"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PERMISSION_RE = /^[a-z_]{1,64}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  try {
    const admin = adminClient();
    const caller = await requireCaller(req, admin);
    if (!caller.isOrgAdmin || !caller.orgId) {
      throw new HttpError(403, "Apenas administradores da organização podem criar usuários.");
    }
    const orgId = caller.orgId;

    const body = await req.json().catch(() => ({}));
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const rawRole = typeof body.role === "string" ? body.role : "user";
    const role = rawRole === "manager" ? "user" : rawRole; // legado do front
    const departmentId = body.departmentId ?? null;
    const cnpjIds: unknown[] = Array.isArray(body.cnpjIds) ? body.cnpjIds : [];
    const permissions: unknown[] = Array.isArray(body.permissions) ? body.permissions : [];

    if (!EMAIL_RE.test(email) || email.length > 254) throw new HttpError(400, "E-mail inválido.");
    if (password.length < 8 || password.length > 128) throw new HttpError(400, "A senha deve ter entre 8 e 128 caracteres.");
    if (!fullName || fullName.length > 150) throw new HttpError(400, "Nome inválido.");
    if (!ALLOWED_ROLES.has(role)) throw new HttpError(400, "Papel inválido.");
    if (departmentId !== null && (typeof departmentId !== "string" || !UUID_RE.test(departmentId))) {
      throw new HttpError(400, "Departamento inválido.");
    }
    if (cnpjIds.length > 200 || !cnpjIds.every((c) => typeof c === "string" && UUID_RE.test(c))) {
      throw new HttpError(400, "CNPJs inválidos.");
    }
    if (permissions.length > 100 || !permissions.every((p) => typeof p === "string" && PERMISSION_RE.test(p))) {
      throw new HttpError(400, "Permissões inválidas.");
    }

    // Vínculos precisam pertencer à organização do chamador.
    if (departmentId) {
      const { data: dept } = await admin.from("departments").select("dept_id")
        .eq("dept_id", departmentId).eq("organization_id", orgId).maybeSingle();
      if (!dept) throw new HttpError(400, "Departamento não pertence à organização.");
    }
    if (cnpjIds.length > 0) {
      const { data: cnpjs } = await admin.from("organization_cnpjs").select("id")
        .in("id", cnpjIds as string[]).eq("organization_id", orgId);
      if ((cnpjs ?? []).length !== new Set(cnpjIds).size) {
        throw new HttpError(400, "CNPJ não pertence à organização.");
      }
    }

    const { data: canAdd, error: limitError } = await admin.rpc("can_org_add_user", { _org_id: orgId });
    if (limitError) throw limitError;
    if (canAdd === false) throw new HttpError(409, "Limite de usuários do plano atingido.");

    // Só agora cria a conta.
    const { data: authUser, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, must_reset_password: true },
    });
    if (authError || !authUser?.user) {
      const msg = authError?.message?.toLowerCase() ?? "";
      if (msg.includes("already") || msg.includes("registered")) {
        throw new HttpError(409, "Já existe um usuário com este e-mail.");
      }
      if ((authError as { code?: string } | null)?.code === "weak_password" || msg.includes("weak")) {
        throw new HttpError(400, "Esta senha foi encontrada em vazamentos públicos de dados e não pode ser usada.");
      }
      throw authError ?? new Error("createUser sem retorno");
    }
    const userId = authUser.user.id;

    try {
      const { error: profileError } = await admin.from("profiles").update({
        organization_id: orgId,
        full_name: fullName,
        must_reset_password: true,
        is_active: true,
        department_id: departmentId,
      }).eq("id", userId);
      if (profileError) throw profileError;

      const { error: roleError } = await admin.from("user_roles")
        .insert({ user_id: userId, organization_id: orgId, role });
      if (roleError) throw roleError;

      if (permissions.length > 0) {
        const { error: permError } = await admin.from("user_permissions").insert(
          [...new Set(permissions as string[])].map((p) => ({ user_id: userId, permission: p, organization_id: orgId })),
        );
        if (permError) throw permError;
      }

      if (cnpjIds.length > 0) {
        const { error: cnpjError } = await admin.from("manager_cnpjs").insert(
          [...new Set(cnpjIds as string[])].map((c) => ({ user_id: userId, organization_cnpj_id: c, organization_id: orgId })),
        );
        if (cnpjError) throw cnpjError;
      }
    } catch (linkError) {
      // Não deixa conta órfã sem organização/papel.
      await admin.auth.admin.deleteUser(userId).catch((e) => console.error("create-org-user rollback:", e));
      throw linkError;
    }

    await admin.from("user_audit_log").insert({
      organization_id: orgId,
      target_user_id: userId,
      performed_by: caller.userId,
      action: "user_created",
      details: { role },
      source: "create-org-user",
    }).then(({ error: e }) => e && console.error("create-org-user audit:", e.code));

    return json({ user: { id: userId, email } });
  } catch (e) {
    return handleError(e, "create-org-user");
  }
});
