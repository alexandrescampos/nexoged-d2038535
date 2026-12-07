CREATE OR REPLACE FUNCTION public.ged_my_structure_scopes()
RETURNS TABLE(tipo_escopo text, referencia_id uuid, herda_permissoes boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
WITH individual AS (
 SELECT e.tipo_escopo::text,e.escopo_referencia_id AS referencia_id,COALESCE(e.herda_permissoes,false) AS herda_permissoes
 FROM public.usuario_escopo e WHERE e.usuario_id=auth.uid() AND e.organization_id=public.get_user_org_id(auth.uid())
)
SELECT * FROM individual UNION ALL
SELECT e.tipo_escopo,e.referencia_id,true FROM public.usuario_perfil up JOIN public.perfil p ON p.perfil_id=up.perfil_id JOIN public.perfil_escopo e ON e.perfil_id=p.perfil_id
WHERE up.usuario_id=auth.uid() AND p.ativo=true AND up.organization_id=public.get_user_org_id(auth.uid()) AND p.organization_id=up.organization_id AND e.organization_id=up.organization_id AND NOT EXISTS(SELECT 1 FROM individual)
$$;
REVOKE ALL ON FUNCTION public.ged_my_structure_scopes() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ged_my_structure_scopes() TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.ged_structure_in_scope(p_org uuid,p_kind text,p_id uuid,p_navigation boolean DEFAULT false)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_uid uuid := auth.uid(); v_result boolean;
BEGIN
 IF v_uid IS NULL THEN RETURN false; END IF;
 IF public.has_role(v_uid,'super_admin') THEN RETURN true; END IF;
 IF p_org IS DISTINCT FROM public.get_user_org_id(v_uid) THEN RETURN false; END IF;
 IF public.has_role_in_org(v_uid,'org_admin',p_org) THEN RETURN true; END IF;
 IF p_kind NOT IN ('DEPARTAMENTO','SETOR','PASTA') THEN RETURN false; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.ged_my_structure_scopes()) THEN RETURN true; END IF;
 IF p_id IS NULL THEN RETURN false; END IF;
 WITH RECURSIVE scopes AS (SELECT * FROM public.ged_my_structure_scopes()),
 org_folders AS (SELECT f.past_id,f.past_id_pai,f.set_id FROM public.folders f WHERE f.organization_id=p_org),
 ancestry AS (
 SELECT f.past_id AS leaf_id,f.past_id AS ancestor_id,f.past_id_pai,f.set_id,ARRAY[f.past_id] AS path FROM org_folders f
 UNION ALL SELECT a.leaf_id,p.past_id,p.past_id_pai,COALESCE(a.set_id,p.set_id),a.path || p.past_id FROM ancestry a JOIN org_folders p ON p.past_id=a.past_id_pai WHERE NOT p.past_id=ANY(a.path)
 ),
 allowed_folders AS (
 SELECT DISTINCT a.leaf_id FROM ancestry a LEFT JOIN public.sectors s ON s.set_id=a.set_id AND s.organization_id=p_org
 JOIN scopes e ON (e.tipo_escopo='PASTA' AND e.referencia_id=a.ancestor_id AND (e.herda_permissoes OR a.leaf_id=a.ancestor_id)) OR (e.tipo_escopo='SETOR' AND e.referencia_id=a.set_id AND e.herda_permissoes) OR (e.tipo_escopo='DEPARTAMENTO' AND e.referencia_id=s.dept_id AND e.herda_permissoes)
 ),
 allowed_sectors AS (
 SELECT s.set_id FROM public.sectors s WHERE s.organization_id=p_org AND (
 EXISTS(SELECT 1 FROM scopes e WHERE (e.tipo_escopo='SETOR' AND e.referencia_id=s.set_id) OR (e.tipo_escopo='DEPARTAMENTO' AND e.referencia_id=s.dept_id AND e.herda_permissoes))
 OR EXISTS(SELECT 1 FROM ancestry a JOIN allowed_folders f ON f.leaf_id=a.leaf_id WHERE a.set_id=s.set_id))
 )
 SELECT CASE p_kind
 WHEN 'PASTA' THEN EXISTS(SELECT 1 FROM allowed_folders f WHERE f.leaf_id=p_id) OR (p_navigation AND EXISTS(SELECT 1 FROM ancestry a JOIN allowed_folders f ON f.leaf_id=a.leaf_id WHERE a.ancestor_id=p_id))
 WHEN 'SETOR' THEN EXISTS(SELECT 1 FROM allowed_sectors s WHERE s.set_id=p_id)
 WHEN 'DEPARTAMENTO' THEN EXISTS(SELECT 1 FROM scopes e WHERE e.tipo_escopo='DEPARTAMENTO' AND e.referencia_id=p_id) OR EXISTS(SELECT 1 FROM public.sectors s JOIN allowed_sectors a ON a.set_id=s.set_id WHERE s.dept_id=p_id AND s.organization_id=p_org)
 ELSE false END INTO v_result;
 RETURN COALESCE(v_result,false);
END;
$$;
REVOKE ALL ON FUNCTION public.ged_structure_in_scope(uuid,text,uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ged_structure_in_scope(uuid,text,uuid,boolean) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.ged_document_in_scope(p_document_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT COALESCE((SELECT public.ged_structure_in_scope(d.organization_id,'PASTA',COALESCE(d.past_id,d.folder_id),false) FROM public.ged_documents d WHERE d.id=p_document_id),false)
$$;
REVOKE ALL ON FUNCTION public.ged_document_in_scope(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ged_document_in_scope(uuid) TO authenticated,service_role;
CREATE POLICY "Department scope boundary" ON public.departments AS RESTRICTIVE FOR SELECT TO authenticated USING (public.ged_structure_in_scope(organization_id,'DEPARTAMENTO',dept_id,true));
CREATE POLICY "Sector scope boundary" ON public.sectors AS RESTRICTIVE FOR SELECT TO authenticated USING (public.ged_structure_in_scope(organization_id,'SETOR',set_id,true));
CREATE POLICY "Folder scope boundary" ON public.folders AS RESTRICTIVE FOR SELECT TO authenticated USING (public.ged_structure_in_scope(organization_id,'PASTA',past_id,true));
CREATE POLICY "Document scope boundary" ON public.ged_documents AS RESTRICTIVE FOR ALL TO authenticated USING (public.ged_structure_in_scope(organization_id,'PASTA',COALESCE(past_id,folder_id),false)) WITH CHECK (public.ged_structure_in_scope(organization_id,'PASTA',COALESCE(past_id,folder_id),false));
CREATE POLICY "Version scope boundary" ON public.ged_document_versions AS RESTRICTIVE FOR ALL TO authenticated USING (public.ged_document_in_scope(document_id)) WITH CHECK (public.ged_document_in_scope(document_id));
CREATE OR REPLACE FUNCTION public._ged_assert_doc(p_document_id uuid,p_level text DEFAULT 'member')
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_uid uuid := auth.uid(); v_doc record;
BEGIN
 IF public._ged_is_backend() THEN RETURN; END IF;
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Não autenticado' USING ERRCODE='42501'; END IF;
 SELECT organization_id,owner_id,created_by INTO v_doc FROM public.ged_documents WHERE id=p_document_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Documento não encontrado'; END IF;
 IF public.has_role(v_uid,'super_admin') THEN RETURN; END IF;
 IF v_doc.organization_id IS DISTINCT FROM public.get_user_org_id(v_uid) OR NOT public.ged_document_in_scope(p_document_id) THEN RAISE EXCEPTION 'Documento não encontrado' USING ERRCODE='42501'; END IF;
 IF p_level='manager' AND NOT public.has_role(v_uid,'org_admin') AND v_uid IS DISTINCT FROM v_doc.owner_id AND v_uid IS DISTINCT FROM v_doc.created_by THEN RAISE EXCEPTION 'Acesso negado' USING ERRCODE='42501'; END IF;
END;
$$;
DO $$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef('public.dashboard_indicators(uuid,date,date)'::regprocedure) INTO definition;
 definition := replace(definition,'WHERE organization_id = p_org_id AND status','WHERE organization_id = p_org_id AND public.ged_document_in_scope(id) AND status');
 definition := replace(definition,'FROM public.folders WHERE organization_id = p_org_id AND past_in_ativa','FROM public.folders WHERE organization_id = p_org_id AND public.ged_structure_in_scope(organization_id,''PASTA'',past_id,false) AND past_in_ativa');
 definition := replace(definition,'FROM public.ged_document_versions'||chr(10)||'  WHERE organization_id = p_org_id;','FROM public.ged_document_versions'||chr(10)||'  WHERE organization_id = p_org_id AND public.ged_document_in_scope(document_id);');
 definition := replace(definition,'WHERE f.organization_id = p_org_id AND f.past_in_ativa','WHERE f.organization_id = p_org_id AND public.ged_structure_in_scope(f.organization_id,''PASTA'',f.past_id,false) AND f.past_in_ativa');
 definition := replace(definition,'WHERE d.organization_id = p_org_id AND d.status','WHERE d.organization_id = p_org_id AND public.ged_document_in_scope(d.id) AND d.status');
 definition := replace(definition,'WHERE l.organization_id = p_org_id AND l.created_at','WHERE l.organization_id = p_org_id AND (l.document_id IS NULL OR public.ged_document_in_scope(l.document_id)) AND l.created_at');
 EXECUTE definition;
END;
$$;