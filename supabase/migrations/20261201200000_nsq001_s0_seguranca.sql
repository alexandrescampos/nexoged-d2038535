-- NSQ-001 / parecer 2026-12-01 — correções S0 de banco
-- GED-NSQ-001 chave secreta embutida em trigger_ocr_queue
-- GED-NSQ-004 org_admin trocando a própria organização (tenant escape) + has_role sem org
-- GED-NSQ-005 link público de documento de outra organização
--
-- Reversão: ver bloco "ROLLBACK" no fim do arquivo (comentado).

-- ============================================================
-- GED-NSQ-001 — fila de OCR sem a secret key
-- O cron passa a enviar um segredo próprio, aleatório, guardado no Vault,
-- e a edge function process-document-ocr confere esse segredo (header x-cron-secret).
-- A secret key antiga DEVE ser rotacionada no painel do Supabase.
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'ocr_cron_secret') THEN
    PERFORM vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'ocr_cron_secret');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.ocr_cron_secret()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, vault
AS $$
  SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'ocr_cron_secret' LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.ocr_cron_secret() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ocr_cron_secret() TO service_role;

CREATE OR REPLACE FUNCTION public.trigger_ocr_queue()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_project_ref CONSTANT TEXT := 'qxziabldmmhlugyvssyi';
  v_secret TEXT := public.ocr_cron_secret();
BEGIN
  IF v_secret IS NULL THEN
    RAISE WARNING 'trigger_ocr_queue: segredo ocr_cron_secret ausente no Vault';
    RETURN;
  END IF;
  PERFORM net.http_post(
    url := 'https://' || v_project_ref || '.supabase.co/functions/v1/process-document-ocr',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', v_secret
    ),
    body := '{"processQueue": true}'::jsonb
  );
END;
$$;
REVOKE ALL ON FUNCTION public.trigger_ocr_queue() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- GED-NSQ-004 — perfil: ninguém além de super_admin/service_role muda organização ou e-mail
-- ============================================================
DROP POLICY IF EXISTS "Usuários podem atualizar seu próprio perfil" ON public.profiles;
CREATE POLICY "Usuários podem atualizar seu próprio perfil" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_is_service BOOLEAN;
  v_is_super BOOLEAN;
  v_is_org_admin BOOLEAN;
BEGIN
  -- Atenção: em SECURITY DEFINER, current_user é sempre o dono da função (postgres);
  -- por isso a versão anterior liberava QUALQUER usuário. Usa-se auth.role()/session_user.
  v_is_service := coalesce(auth.role(), '') = 'service_role'
               OR (auth.uid() IS NULL AND session_user IN ('postgres', 'supabase_admin'));
  IF v_is_service THEN
    RETURN NEW;
  END IF;

  v_is_super := public.has_role(auth.uid(), 'super_admin');
  IF v_is_super THEN
    RETURN NEW;
  END IF;

  -- Organização e e-mail: imutáveis para qualquer usuário do app (inclusive org_admin).
  NEW.organization_id := OLD.organization_id;
  NEW.email := OLD.email;
  NEW.created_by := OLD.created_by;

  -- org_admin pode ativar/inativar e exigir troca de senha de OUTROS usuários da própria org.
  v_is_org_admin := public.has_role(auth.uid(), 'org_admin')
                    AND OLD.organization_id = public.get_user_org_id(auth.uid())
                    AND OLD.id <> auth.uid();
  IF NOT v_is_org_admin THEN
    NEW.is_active := OLD.is_active;
    NEW.must_reset_password := OLD.must_reset_password;
  END IF;

  RETURN NEW;
END;
$function$;

-- Papéis passam a valer só na organização do perfil (super_admin continua global).
-- Antes, normaliza papéis não-super sem organização para a organização do perfil.
UPDATE public.user_roles ur
   SET organization_id = p.organization_id
  FROM public.profiles p
 WHERE ur.user_id = p.id
   AND ur.organization_id IS NULL
   AND ur.role <> 'super_admin'
   AND p.organization_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.user_roles ur
     WHERE ur.user_id = _user_id
       AND ur.role = _role
       AND (
         _role = 'super_admin'
         OR ur.organization_id = (SELECT p.organization_id FROM public.profiles p WHERE p.id = _user_id)
       )
  )
$$;

-- ============================================================
-- GED-NSQ-005 — links públicos só via RPC create_document_share (que valida a org do documento)
-- ============================================================
REVOKE INSERT, UPDATE ON public.ged_document_shares FROM authenticated;

DROP POLICY IF EXISTS "Org members create shares" ON public.ged_document_shares;
CREATE POLICY "Org members create shares" ON public.ged_document_shares
  FOR INSERT TO authenticated
  WITH CHECK (
    organization_id = public.get_user_org_id(auth.uid())
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.ged_documents d
       WHERE d.id = document_id AND d.organization_id = ged_document_shares.organization_id
    )
  );

DROP POLICY IF EXISTS "Org members update own shares" ON public.ged_document_shares;
CREATE POLICY "Org members update own shares" ON public.ged_document_shares
  FOR UPDATE TO authenticated
  USING (organization_id = public.get_user_org_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (
    (organization_id = public.get_user_org_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
    AND EXISTS (
      SELECT 1 FROM public.ged_documents d
       WHERE d.id = document_id AND d.organization_id = ged_document_shares.organization_id
    )
  );

-- Links já criados apontando para documento de outra organização: revogar.
UPDATE public.ged_document_shares s
   SET revoked = true
  FROM public.ged_documents d
 WHERE d.id = s.document_id
   AND d.organization_id <> s.organization_id
   AND coalesce(s.revoked, false) = false;

-- ============================================================
-- ROLLBACK (manual, apenas se necessário):
--   GRANT INSERT, UPDATE ON public.ged_document_shares TO authenticated;
--   Recriar has_role/protect_profile_fields a partir de 20260304221431 e 20260518145509.
--   NUNCA restaurar a versão de trigger_ocr_queue com a chave embutida.
-- ============================================================
