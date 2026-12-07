// Redefinição de senha de usuário por administrador.
// GED-NSQ-002: exige JWT; super_admin redefine qualquer usuário; org_admin só usuários
// da própria organização e nunca um super_admin.
import { adminClient, corsHeaders, handleError, HttpError, json, requireCaller, UUID_RE } from "../_shared/auth.ts";

function translateAuthError(error: { code?: string; message?: string }): { message: string; status: number } {
  const code = error.code || "";
  const msg = error.message?.toLowerCase() || "";
  if (code === "weak_password" || msg.includes("weak")) {
    return {
      message: "Esta senha foi encontrada em vazamentos públicos de dados e não pode ser usada. Escolha uma senha diferente e mais original.",
      status: 400,
    };
  }
  if (msg.includes("user not found")) return { message: "Usuário não encontrado no sistema.", status: 404 };
  return { message: "Não foi possível redefinir a senha. Tente novamente em alguns minutos.", status: 500 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  try {
    const admin = adminClient();
    const caller = await requireCaller(req, admin);
    if (!caller.isSuperAdmin && !caller.isOrgAdmin) {
      throw new HttpError(403, "Apenas administradores podem redefinir senhas.");
    }

    const body = await req.json().catch(() => ({}));
    const userId = typeof body.userId === "string" ? body.userId : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    const mustResetOnLogin = body.mustResetOnLogin === true;

    if (!UUID_RE.test(userId)) throw new HttpError(400, "Usuário inválido.");
    if (newPassword.length < 8 || newPassword.length > 128) {
      throw new HttpError(400, "A senha deve ter entre 8 e 128 caracteres.");
    }

    if (!caller.isSuperAdmin) {
      const { data: target } = await admin
        .from("profiles")
        .select("organization_id")
        .eq("id", userId)
        .maybeSingle();
      if (!target || target.organization_id !== caller.orgId) {
        throw new HttpError(404, "Usuário não encontrado no sistema.");
      }
      const { data: targetSuper } = await admin
        .from("user_roles")
        .select("id")
        .eq("user_id", userId)
        .eq("role", "super_admin")
        .limit(1);
      if (targetSuper && targetSuper.length > 0) {
        throw new HttpError(403, "Sem permissão para redefinir a senha deste usuário.");
      }
    }

    const { error } = await admin.auth.admin.updateUserById(userId, {
      password: newPassword,
      user_metadata: { must_reset_password: mustResetOnLogin },
    });
    if (error) {
      console.error("reset-org-user-password updateUserById:", error.code ?? error.message);
      const t = translateAuthError(error as { code?: string; message?: string });
      return json({ error: t.message, code: (error as { code?: string }).code ?? "" }, t.status);
    }

    // A nova senha inicia um novo prazo de validade, independentemente da opção
    // de troca no próximo login. Manter a data antiga reativava a exigência por expiração.
    const { data: updatedProfile, error: profileError } = await admin
      .from("profiles")
      .update({
        must_reset_password: mustResetOnLogin,
        password_updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select("must_reset_password, password_updated_at")
      .single();
    if (profileError || !updatedProfile || updatedProfile.must_reset_password !== mustResetOnLogin) {
      console.error("reset-org-user-password profile:", profileError?.code ?? "profile_not_updated");
      return json({
        error: "A senha foi alterada, mas não foi possível salvar a opção de troca no próximo login. Repita a redefinição para concluir.",
      }, 500);
    }

    await admin.from("user_audit_log").insert({
      organization_id: caller.isSuperAdmin ? null : caller.orgId,
      target_user_id: userId,
      performed_by: caller.userId,
      action: "password_reset_by_admin",
      details: { must_reset_on_login: mustResetOnLogin },
      source: "reset-org-user-password",
    }).then(({ error: e }) => e && console.error("reset-org-user-password audit:", e.code));

    return json({ message: "Senha redefinida com sucesso" });
  } catch (e) {
    return handleError(e, "reset-org-user-password");
  }
});
