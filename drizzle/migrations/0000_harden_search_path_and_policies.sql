ALTER FUNCTION public.dashboard_indicators(uuid,date,date) SET search_path = public;
ALTER FUNCTION public.check_user_is_admin(uuid) SET search_path = public;
DROP POLICY IF EXISTS "Everyone can view permissions" ON public.permissao;
CREATE POLICY "Signed-in users can view permissions" ON public.permissao FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS employee_documents_no_update ON storage.objects;