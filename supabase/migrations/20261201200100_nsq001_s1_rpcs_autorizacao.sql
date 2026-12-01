-- NSQ-001 / parecer 2026-12-01 — correções S1 de banco
-- GED-NSQ-006 RPCs SECURITY DEFINER de versão/workflow/assinatura/OCR sem checagem de usuário/organização
-- GED-NSQ-008 autorização individual (documento_usuario_autorizado) aceitando documento de outra organização
--
-- Cada RPC abaixo é a definição final vigente (arquivo-base indicado) com a checagem
-- injetada no início do corpo; o restante da lógica não foi alterado.
-- Reversão: reaplicar as definições dos arquivos-base (não recomendado).

-- ============================================================
-- Helpers de autorização (lançam exceção; não revelam se o documento existe em outra org)
-- ============================================================
CREATE OR REPLACE FUNCTION public._ged_is_backend()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT coalesce(auth.role(), '') = 'service_role'
      OR (auth.uid() IS NULL AND session_user IN ('postgres', 'supabase_admin'))
$$;

-- p_level: 'member'  = membro da organização do documento;
--          'manager' = org_admin, dono (owner_id) ou criador do documento.
CREATE OR REPLACE FUNCTION public._ged_assert_doc(p_document_id uuid, p_level text DEFAULT 'member')
RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_doc record;
BEGIN
  IF public._ged_is_backend() THEN RETURN; END IF;
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Não autenticado' USING ERRCODE = '42501'; END IF;

  SELECT organization_id, owner_id, created_by INTO v_doc
    FROM public.ged_documents WHERE id = p_document_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Documento não encontrado'; END IF;

  IF public.has_role(v_uid, 'super_admin') THEN RETURN; END IF;

  IF v_doc.organization_id IS DISTINCT FROM public.get_user_org_id(v_uid) THEN
    RAISE EXCEPTION 'Documento não encontrado';
  END IF;

  IF p_level = 'manager'
     AND NOT public.has_role(v_uid, 'org_admin')
     AND v_uid IS DISTINCT FROM v_doc.owner_id
     AND v_uid IS DISTINCT FROM v_doc.created_by THEN
    RAISE EXCEPTION 'Acesso negado' USING ERRCODE = '42501';
  END IF;
END;
$$;

-- Etapa de aprovação: mesma org e (org_admin, ou etapa sem perfil, ou usuário no perfil responsável).
CREATE OR REPLACE FUNCTION public._ged_assert_approval_step(p_etapa_id uuid)
RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v record;
BEGIN
  IF public._ged_is_backend() THEN RETURN; END IF;
  SELECT documento_id, perfil_responsavel_id INTO v FROM public.documento_aprovacao WHERE id = p_etapa_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Etapa não encontrada'; END IF;
  PERFORM public._ged_assert_doc(v.documento_id, 'member');
  IF public.has_role(v_uid, 'super_admin') OR public.has_role(v_uid, 'org_admin') THEN RETURN; END IF;
  IF v.perfil_responsavel_id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.usuario_perfil up
        WHERE up.usuario_id = v_uid AND up.perfil_id = v.perfil_responsavel_id) THEN
    RAISE EXCEPTION 'Você não é responsável por esta etapa de aprovação' USING ERRCODE = '42501';
  END IF;
END;
$$;

-- Assinatura: mesma org e o chamador precisa ser o assinante previsto (usuário ou perfil).
-- Sem bypass de administrador: assinatura é ato pessoal (prova legal, L3).
CREATE OR REPLACE FUNCTION public._ged_assert_signer(p_assinatura_id uuid)
RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v record;
BEGIN
  IF public._ged_is_backend() THEN RETURN; END IF;
  SELECT documento_id, assinante_id, perfil_assinante_id INTO v
    FROM public.documento_assinatura WHERE id = p_assinatura_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Assinatura não encontrada'; END IF;
  PERFORM public._ged_assert_doc(v.documento_id, 'member');
  IF v.assinante_id IS NOT NULL AND v.assinante_id <> v_uid THEN
    RAISE EXCEPTION 'Esta assinatura está designada a outro usuário' USING ERRCODE = '42501';
  END IF;
  IF v.perfil_assinante_id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.usuario_perfil up
        WHERE up.usuario_id = v_uid AND up.perfil_id = v.perfil_assinante_id) THEN
    RAISE EXCEPTION 'Você não pertence ao perfil assinante desta etapa' USING ERRCODE = '42501';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public._ged_is_backend() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public._ged_assert_doc(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public._ged_assert_approval_step(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public._ged_assert_signer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._ged_is_backend() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public._ged_assert_doc(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public._ged_assert_approval_step(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public._ged_assert_signer(uuid) TO authenticated, service_role;

-- ============================================================
-- GED-NSQ-006 — RPCs com checagem
-- ============================================================
-- create_document_version (base: 20260616024250_0ac5e757-b457-447d-a645-3a65781b5585.sql)
CREATE OR REPLACE FUNCTION public.create_document_version(
  p_document_id UUID,
  p_bump_type TEXT,
  p_change_description TEXT,
  p_file_path TEXT,
  p_file_name TEXT,
  p_file_size BIGINT,
  p_mime_type TEXT,
  p_title TEXT DEFAULT NULL,
  p_based_on UUID DEFAULT NULL,
  p_is_restoration BOOLEAN DEFAULT false
)
RETURNS public.ged_document_versions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org UUID;
  v_last RECORD;
  v_major INT;
  v_minor INT;
  v_label TEXT;
  v_new public.ged_document_versions;
  v_next_num INT;
BEGIN
  PERFORM public._ged_assert_doc(p_document_id, 'member');
  IF p_file_path IS NULL OR NOT (
       p_file_path LIKE 'documents/' || p_document_id::text || '/%'
    OR p_file_path LIKE (SELECT organization_id::text FROM public.ged_documents WHERE id = p_document_id) || '/' || p_document_id::text || '/%'
    OR EXISTS (SELECT 1 FROM public.ged_document_versions WHERE document_id = p_document_id AND file_path = p_file_path)
  ) THEN
    RAISE EXCEPTION 'Caminho de arquivo inválido para este documento';
  END IF;
  IF p_change_description IS NULL OR length(trim(p_change_description)) = 0 THEN
    RAISE EXCEPTION 'Observação de alteração é obrigatória';
  END IF;

  SELECT organization_id INTO v_org FROM public.ged_documents WHERE id = p_document_id;
  IF v_org IS NULL THEN RAISE EXCEPTION 'Documento não encontrado'; END IF;

  -- Lock row to avoid races
  PERFORM 1 FROM public.ged_documents WHERE id = p_document_id FOR UPDATE;

  SELECT version_major, version_minor, version_number INTO v_last
    FROM public.ged_document_versions
    WHERE document_id = p_document_id AND status <> 'CANCELADA'
    ORDER BY version_major DESC, version_minor DESC LIMIT 1;

  IF v_last IS NULL THEN
    v_major := 1; v_minor := 0;
  ELSIF p_bump_type = 'major' THEN
    v_major := v_last.version_major + 1; v_minor := 0;
  ELSE
    v_major := v_last.version_major; v_minor := v_last.version_minor + 1;
  END IF;
  v_label := v_major || '.' || v_minor;

  SELECT COALESCE(MAX(version_number),0)+1 INTO v_next_num
    FROM public.ged_document_versions WHERE document_id = p_document_id;

  INSERT INTO public.ged_document_versions(
    document_id, version_number, file_path, file_name, file_size, mime_type, created_by,
    version_label, version_major, version_minor, title, change_description, status,
    based_on_version_id, is_restoration, organization_id
  ) VALUES (
    p_document_id, v_next_num, p_file_path, p_file_name, p_file_size, p_mime_type, auth.uid(),
    v_label, v_major, v_minor, p_title, p_change_description, 'RASCUNHO',
    p_based_on, p_is_restoration, v_org
  ) RETURNING * INTO v_new;

  UPDATE public.ged_documents
    SET current_version_id = v_new.id,
        latest_version_number = v_label,
        latest_version_at = now(),
        updated_at = now()
    WHERE id = p_document_id;

  INSERT INTO public.ged_audit_log(organization_id, document_id, user_id, action, details)
  VALUES (v_org, p_document_id, auth.uid(),
    CASE WHEN p_is_restoration THEN 'version_restored' ELSE 'version_created' END,
    jsonb_build_object('version_id', v_new.id, 'version_label', v_label, 'change_description', p_change_description));

  BEGIN
    PERFORM public.enqueue_document_ocr(p_document_id, v_new.id, 5);
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  RETURN v_new;
END;
$$;

-- restore_document_version (base: 20260616024250_0ac5e757-b457-447d-a645-3a65781b5585.sql)
CREATE OR REPLACE FUNCTION public.restore_document_version(p_version_id UUID)
RETURNS public.ged_document_versions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old public.ged_document_versions;
  v_new public.ged_document_versions;
BEGIN
  PERFORM public._ged_assert_doc((SELECT document_id FROM public.ged_document_versions WHERE id = p_version_id), 'member');
  SELECT * INTO v_old FROM public.ged_document_versions WHERE id = p_version_id;
  IF v_old.id IS NULL THEN RAISE EXCEPTION 'Versão não encontrada'; END IF;

  SELECT * INTO v_new FROM public.create_document_version(
    v_old.document_id, 'minor',
    'Restauração da versão ' || v_old.version_label,
    v_old.file_path, v_old.file_name, v_old.file_size, v_old.mime_type,
    v_old.title, v_old.id, true
  );
  RETURN v_new;
END;
$$;

-- cancel_document_version (base: 20260616024250_0ac5e757-b457-447d-a645-3a65781b5585.sql)
CREATE OR REPLACE FUNCTION public.cancel_document_version(p_version_id UUID, p_reason TEXT DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_v public.ged_document_versions;
BEGIN
  PERFORM public._ged_assert_doc((SELECT document_id FROM public.ged_document_versions WHERE id = p_version_id), 'manager');
  SELECT * INTO v_v FROM public.ged_document_versions WHERE id = p_version_id;
  IF v_v.id IS NULL THEN RAISE EXCEPTION 'Versão não encontrada'; END IF;
  IF v_v.status = 'ASSINADA' THEN RAISE EXCEPTION 'Versão assinada não pode ser cancelada'; END IF;

  UPDATE public.ged_document_versions SET status = 'CANCELADA' WHERE id = p_version_id;

  INSERT INTO public.ged_audit_log(organization_id, document_id, user_id, action, details)
  VALUES (v_v.organization_id, v_v.document_id, auth.uid(), 'version_cancelled',
    jsonb_build_object('version_id', p_version_id, 'reason', p_reason));
END;
$$;

-- approve_document_version (base: 20260616024250_0ac5e757-b457-447d-a645-3a65781b5585.sql)
CREATE OR REPLACE FUNCTION public.approve_document_version(p_version_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_v public.ged_document_versions;
BEGIN
  PERFORM public._ged_assert_doc((SELECT document_id FROM public.ged_document_versions WHERE id = p_version_id), 'manager');
  SELECT * INTO v_v FROM public.ged_document_versions WHERE id = p_version_id;
  IF v_v.id IS NULL THEN RAISE EXCEPTION 'Versão não encontrada'; END IF;

  UPDATE public.ged_document_versions
    SET status='APROVADA', approved_by=auth.uid(), approved_at=now()
    WHERE id = p_version_id;

  INSERT INTO public.ged_audit_log(organization_id, document_id, user_id, action, details)
  VALUES (v_v.organization_id, v_v.document_id, auth.uid(), 'version_approved',
    jsonb_build_object('version_id', p_version_id));
END;
$$;

-- apply_document_type_policy (base: 20260617143727_cec5e809-1ef5-4f48-bc92-73f719a0347c.sql)
CREATE OR REPLACE FUNCTION public.apply_document_type_policy(p_document_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_doc public.ged_documents;
  v_tipo public.ged_document_types;
  v_politica public.politica_assinatura;
  v_etapas_count INT := 0;
  v_assin_count INT := 0;
  r RECORD;
BEGIN
  PERFORM public._ged_assert_doc(p_document_id, 'member');
  SELECT * INTO v_doc FROM public.ged_documents WHERE id = p_document_id;
  IF v_doc.id IS NULL THEN RAISE EXCEPTION 'Documento não encontrado'; END IF;
  IF v_doc.document_type_id IS NULL THEN RETURN jsonb_build_object('applied', false, 'reason','sem tipo'); END IF;

  SELECT * INTO v_tipo FROM public.ged_document_types WHERE id = v_doc.document_type_id;

  DELETE FROM public.documento_aprovacao WHERE documento_id = p_document_id AND status = 'PENDENTE';
  DELETE FROM public.documento_assinatura WHERE documento_id = p_document_id AND status = 'PENDENTE';

  IF v_tipo.fluxo_aprovacao_id IS NOT NULL THEN
    FOR r IN SELECT * FROM public.fluxo_aprovacao_etapa WHERE fluxo_id = v_tipo.fluxo_aprovacao_id ORDER BY ordem
    LOOP
      INSERT INTO public.documento_aprovacao(organization_id, documento_id, fluxo_id, etapa_id, ordem, nome_etapa, perfil_responsavel_id)
      VALUES (v_doc.organization_id, p_document_id, v_tipo.fluxo_aprovacao_id, r.id, r.ordem, r.nome_etapa, r.perfil_responsavel_id);
      v_etapas_count := v_etapas_count + 1;
    END LOOP;
  END IF;

  SELECT * INTO v_politica FROM public.politica_assinatura WHERE id = v_tipo.politica_assinatura_id;
  FOR r IN SELECT * FROM public.fluxo_assinatura WHERE tipo_documento_id = v_tipo.id ORDER BY ordem
  LOOP
    INSERT INTO public.documento_assinatura(organization_id, documento_id, versao_id, ordem, perfil_assinante_id, assinatura_obrigatoria, tipo_assinatura)
    VALUES (v_doc.organization_id, p_document_id, v_doc.current_version_id, r.ordem, r.perfil_assinante_id, r.assinatura_obrigatoria,
            COALESCE(v_politica.tipo_assinatura, r.tipo_assinatura));
    v_assin_count := v_assin_count + 1;
  END LOOP;

  UPDATE public.ged_documents
    SET sigilo = COALESCE(v_doc.sigilo, COALESCE(v_tipo.nivel_sigilo_padrao::public.sigilo_nivel, 'INTERNO'::public.sigilo_nivel))
  WHERE id = p_document_id;

  INSERT INTO public.ged_audit_log(organization_id, document_id, user_id, action, details)
  VALUES (v_doc.organization_id, p_document_id, auth.uid(), 'policy_applied',
          jsonb_build_object('tipo_id', v_tipo.id, 'etapas', v_etapas_count, 'assinantes', v_assin_count));

  RETURN jsonb_build_object('applied', true, 'etapas', v_etapas_count, 'assinantes', v_assin_count);
END $function$;

-- submit_for_approval (base: 20260616175829_1713aad6-a556-464e-929f-21cacc0fa07f.sql)
CREATE OR REPLACE FUNCTION public.submit_for_approval(p_document_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_doc public.ged_documents;
BEGIN
  PERFORM public._ged_assert_doc(p_document_id, 'member');
  SELECT * INTO v_doc FROM public.ged_documents WHERE id = p_document_id;
  IF v_doc.id IS NULL THEN RAISE EXCEPTION 'Documento não encontrado'; END IF;

  -- Garante que as instâncias existem
  IF NOT EXISTS (SELECT 1 FROM public.documento_aprovacao WHERE documento_id = p_document_id) THEN
    PERFORM public.apply_document_type_policy(p_document_id);
  END IF;

  UPDATE public.ged_documents SET status = 'AGUARDANDO_APROVACAO', updated_at = now() WHERE id = p_document_id;

  INSERT INTO public.ged_audit_log(organization_id, document_id, user_id, action, details)
  VALUES (v_doc.organization_id, p_document_id, auth.uid(), 'approval_submitted', '{}'::jsonb);
END $$;

-- approve_step (base: 20260616175829_1713aad6-a556-464e-929f-21cacc0fa07f.sql)
CREATE OR REPLACE FUNCTION public.approve_step(p_etapa_instancia_id UUID, p_comentario TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v public.documento_aprovacao;
  v_pendentes INT;
BEGIN
  PERFORM public._ged_assert_approval_step(p_etapa_instancia_id);
  SELECT * INTO v FROM public.documento_aprovacao WHERE id = p_etapa_instancia_id;
  IF v.id IS NULL THEN RAISE EXCEPTION 'Etapa não encontrada'; END IF;
  IF v.status <> 'PENDENTE' THEN RAISE EXCEPTION 'Etapa já decidida'; END IF;

  UPDATE public.documento_aprovacao
    SET status = 'APROVADA', aprovador_id = auth.uid(), decidido_em = now(), comentario = p_comentario
    WHERE id = p_etapa_instancia_id;

  SELECT COUNT(*) INTO v_pendentes FROM public.documento_aprovacao
    WHERE documento_id = v.documento_id AND status = 'PENDENTE';

  IF v_pendentes = 0 THEN
    UPDATE public.ged_documents
      SET status = CASE WHEN EXISTS (SELECT 1 FROM public.documento_assinatura WHERE documento_id = v.documento_id AND status='PENDENTE')
                        THEN 'AGUARDANDO_ASSINATURA' ELSE 'APROVADO' END,
          updated_at = now()
      WHERE id = v.documento_id;
  END IF;

  INSERT INTO public.ged_audit_log(organization_id, document_id, user_id, action, details)
  VALUES (v.organization_id, v.documento_id, auth.uid(), 'approval_approved',
          jsonb_build_object('etapa_id', p_etapa_instancia_id, 'comentario', p_comentario));
END $$;

-- reject_step (base: 20260616175829_1713aad6-a556-464e-929f-21cacc0fa07f.sql)
CREATE OR REPLACE FUNCTION public.reject_step(p_etapa_instancia_id UUID, p_comentario TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v public.documento_aprovacao;
BEGIN
  PERFORM public._ged_assert_approval_step(p_etapa_instancia_id);
  SELECT * INTO v FROM public.documento_aprovacao WHERE id = p_etapa_instancia_id;
  IF v.id IS NULL THEN RAISE EXCEPTION 'Etapa não encontrada'; END IF;

  UPDATE public.documento_aprovacao
    SET status = 'REPROVADA', aprovador_id = auth.uid(), decidido_em = now(), comentario = p_comentario
    WHERE id = p_etapa_instancia_id;

  UPDATE public.ged_documents SET status = 'EM_REVISAO', updated_at = now() WHERE id = v.documento_id;

  INSERT INTO public.ged_audit_log(organization_id, document_id, user_id, action, details)
  VALUES (v.organization_id, v.documento_id, auth.uid(), 'approval_rejected',
          jsonb_build_object('etapa_id', p_etapa_instancia_id, 'comentario', p_comentario));
END $$;

-- sign_document (base: 20260616175829_1713aad6-a556-464e-929f-21cacc0fa07f.sql)
CREATE OR REPLACE FUNCTION public.sign_document(
  p_assinatura_id UUID,
  p_tipo public.tipo_assinatura,
  p_hash_evidencia TEXT DEFAULT NULL,
  p_certificado JSONB DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v public.documento_assinatura;
  v_tipo_doc public.ged_document_types;
  v_politica public.politica_assinatura;
  v_doc public.ged_documents;
  v_pendentes INT;
BEGIN
  PERFORM public._ged_assert_signer(p_assinatura_id);
  SELECT * INTO v FROM public.documento_assinatura WHERE id = p_assinatura_id;
  IF v.id IS NULL THEN RAISE EXCEPTION 'Assinatura não encontrada'; END IF;
  IF v.status <> 'PENDENTE' THEN RAISE EXCEPTION 'Assinatura já registrada'; END IF;

  SELECT * INTO v_doc FROM public.ged_documents WHERE id = v.documento_id;
  SELECT * INTO v_tipo_doc FROM public.ged_document_types WHERE id = v_doc.document_type_id;
  SELECT * INTO v_politica FROM public.politica_assinatura WHERE id = v_tipo_doc.politica_assinatura_id;

  -- Validação de conformidade de tipo
  IF v_politica.id IS NOT NULL THEN
    IF v_politica.tipo_assinatura = 'QUALIFICADA' AND p_tipo <> 'QUALIFICADA' THEN
      RAISE EXCEPTION 'Política exige assinatura QUALIFICADA (ICP-Brasil A1/A3)';
    END IF;
    IF v_politica.tipo_assinatura = 'AVANCADA' AND p_tipo NOT IN ('AVANCADA','QUALIFICADA') THEN
      RAISE EXCEPTION 'Política exige assinatura AVANCADA (Gov.br/MFA/OTP) ou superior';
    END IF;
    IF v_politica.certificado_obrigatorio AND p_certificado IS NULL THEN
      RAISE EXCEPTION 'Certificado obrigatório para esta política';
    END IF;
  END IF;

  UPDATE public.documento_assinatura
    SET status='ASSINADA', assinante_id=auth.uid(), assinado_em=now(),
        tipo_assinatura=p_tipo, hash_evidencia=p_hash_evidencia, certificado_info=p_certificado
    WHERE id = p_assinatura_id;

  SELECT COUNT(*) INTO v_pendentes FROM public.documento_assinatura
    WHERE documento_id = v.documento_id AND status='PENDENTE' AND assinatura_obrigatoria = true;

  IF v_pendentes = 0 THEN
    UPDATE public.ged_documents SET status='ASSINADO', updated_at=now() WHERE id = v.documento_id;
  END IF;

  INSERT INTO public.ged_audit_log(organization_id, document_id, user_id, action, details)
  VALUES (v.organization_id, v.documento_id, auth.uid(), 'document_signed',
          jsonb_build_object('assinatura_id', p_assinatura_id, 'tipo', p_tipo));
END $$;

-- archive_document (base: 20260616175829_1713aad6-a556-464e-929f-21cacc0fa07f.sql)
CREATE OR REPLACE FUNCTION public.archive_document(p_document_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_doc public.ged_documents;
  v_tipo public.ged_document_types;
  v_politica public.politica_assinatura;
  v_pendentes INT;
BEGIN
  PERFORM public._ged_assert_doc(p_document_id, 'manager');
  SELECT * INTO v_doc FROM public.ged_documents WHERE id = p_document_id;
  IF v_doc.id IS NULL THEN RAISE EXCEPTION 'Documento não encontrado'; END IF;

  SELECT * INTO v_tipo FROM public.ged_document_types WHERE id = v_doc.document_type_id;
  SELECT * INTO v_politica FROM public.politica_assinatura WHERE id = v_tipo.politica_assinatura_id;

  IF v_politica.assinatura_obrigatoria THEN
    SELECT COUNT(*) INTO v_pendentes FROM public.documento_assinatura
      WHERE documento_id = p_document_id AND status='PENDENTE' AND assinatura_obrigatoria = true;
    IF v_pendentes > 0 THEN
      RAISE EXCEPTION 'Documento não pode ser arquivado: assinaturas pendentes';
    END IF;
  END IF;

  UPDATE public.ged_documents SET status='ARQUIVADO', updated_at=now() WHERE id = p_document_id;

  INSERT INTO public.ged_audit_log(organization_id, document_id, user_id, action, details)
  VALUES (v_doc.organization_id, p_document_id, auth.uid(), 'document_archived', '{}'::jsonb);
END $$;

-- enqueue_document_ocr (base: 20260611031131_81cc8529-631a-4c22-b786-78acb1455459.sql)
CREATE OR REPLACE FUNCTION public.enqueue_document_ocr(
  p_documento_id UUID, p_versao_id UUID DEFAULT NULL, p_prioridade INTEGER DEFAULT 5
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_org UUID; v_id UUID;
BEGIN
  PERFORM public._ged_assert_doc(p_documento_id, 'member');
  IF p_versao_id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.ged_document_versions WHERE id = p_versao_id AND document_id = p_documento_id) THEN
    RAISE EXCEPTION 'Versão não pertence ao documento';
  END IF;
  SELECT organization_id INTO v_org FROM public.ged_documents WHERE id = p_documento_id;
  IF v_org IS NULL THEN RAISE EXCEPTION 'Documento não encontrado'; END IF;
  INSERT INTO public.documento_ocr_fila (documento_id, versao_id, organization_id, prioridade)
  VALUES (p_documento_id, p_versao_id, v_org, p_prioridade) RETURNING id INTO v_id;
  INSERT INTO public.documento_ocr (documento_id, versao_id, organization_id, status)
  VALUES (p_documento_id, p_versao_id, v_org, 'pendente')
  ON CONFLICT (documento_id, versao_id) DO UPDATE SET status = 'pendente', updated_at = now();
  RETURN v_id;
END;
$$;

-- Sem execução anônima: só usuários autenticados (a checagem acima vale por dentro).
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.create_document_version(uuid,text,text,text,text,bigint,text,text,uuid,boolean)',
    'public.restore_document_version(uuid)',
    'public.cancel_document_version(uuid,text)',
    'public.approve_document_version(uuid)',
    'public.apply_document_type_policy(uuid)',
    'public.submit_for_approval(uuid)',
    'public.approve_step(uuid,text)',
    'public.reject_step(uuid,text)',
    'public.sign_document(uuid,public.tipo_assinatura,text,jsonb)',
    'public.archive_document(uuid)',
    'public.enqueue_document_ocr(uuid,uuid,integer)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f);
  END LOOP;
END $$;

-- ============================================================
-- GED-NSQ-008 — autorização individual só para documento da própria organização
-- ============================================================
CREATE OR REPLACE FUNCTION public.validate_documento_usuario_autorizado()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_doc_org uuid; v_user_org uuid;
BEGIN
  SELECT organization_id INTO v_doc_org FROM public.ged_documents WHERE id = NEW.documento_id;
  SELECT organization_id INTO v_user_org FROM public.profiles WHERE id = NEW.usuario_id;
  IF v_doc_org IS NULL OR v_user_org IS NULL OR v_doc_org <> v_user_org THEN
    RAISE EXCEPTION 'Documento e usuário precisam ser da mesma organização';
  END IF;
  IF NOT public._ged_is_backend()
     AND NOT public.has_role(auth.uid(), 'super_admin')
     AND v_doc_org IS DISTINCT FROM public.get_user_org_id(auth.uid()) THEN
    RAISE EXCEPTION 'Documento não encontrado';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_dua ON public.documento_usuario_autorizado;
CREATE TRIGGER trg_validate_dua
  BEFORE INSERT OR UPDATE ON public.documento_usuario_autorizado
  FOR EACH ROW EXECUTE FUNCTION public.validate_documento_usuario_autorizado();

-- Remove autorizações já gravadas entre organizações diferentes.
DELETE FROM public.documento_usuario_autorizado dua
 USING public.ged_documents d, public.profiles p
 WHERE d.id = dua.documento_id
   AND p.id = dua.usuario_id
   AND d.organization_id <> p.organization_id;

-- usuario_perfil: o perfil precisa ser da mesma organização do usuário.
CREATE OR REPLACE FUNCTION public.validate_usuario_perfil_org()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_perfil_org uuid; v_user_org uuid;
BEGIN
  SELECT organization_id INTO v_perfil_org FROM public.perfil WHERE perfil_id = NEW.perfil_id;
  SELECT organization_id INTO v_user_org FROM public.profiles WHERE id = NEW.usuario_id;
  IF v_perfil_org IS DISTINCT FROM v_user_org THEN
    RAISE EXCEPTION 'Perfil e usuário precisam ser da mesma organização';
  END IF;
  NEW.organization_id := v_user_org;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_usuario_perfil_org ON public.usuario_perfil;
CREATE TRIGGER trg_validate_usuario_perfil_org
  BEFORE INSERT OR UPDATE ON public.usuario_perfil
  FOR EACH ROW EXECUTE FUNCTION public.validate_usuario_perfil_org();
