DO $$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef('public.create_document_share(uuid,timestamptz,integer,text)'::regprocedure) INTO definition;
 definition := regexp_replace(definition,'BEGIN\n','BEGIN'||chr(10)||'  PERFORM public._ged_assert_doc(p_document_id, ''member'');'||chr(10));
 EXECUTE definition;
 SELECT pg_get_functiondef('public.sign_document_adhoc(uuid,uuid,text,jsonb,text)'::regprocedure) INTO definition;
 definition := regexp_replace(definition,'BEGIN\n','BEGIN'||chr(10)||'  PERFORM public._ged_assert_doc(p_documento_id, ''member'');'||chr(10));
 EXECUTE definition;
END;
$$;