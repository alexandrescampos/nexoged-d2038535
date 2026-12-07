// Run: node tests/db/structure-scope.mjs [migration.sql]
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const root = new URL("../../drizzle/migrations/", import.meta.url);
const file = process.argv[2] ?? new URL(readdirSync(root).find(name => name.endsWith("_ged_structure_scope.sql")) ?? "missing.sql", root);
const db = new PGlite();
const id = n => `00000000-0000-0000-0000-${String(n).padStart(12,"0")}`;
const org=id(1), other=id(2), alex=id(11), paula=id(12), admin=id(13), foreign=id(14), cnd=id(21), rh=id(22), sector=id(31), rhSector=id(32), folder=id(41), child=id(42), rhFolder=id(43), doc=id(51), rhDoc=id(52), profile=id(61);
await db.exec(`
CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
GRANT USAGE ON SCHEMA auth TO authenticated,anon;
CREATE TABLE profiles(id uuid,organization_id uuid);
CREATE TABLE user_roles(user_id uuid,role text,organization_id uuid);
CREATE TABLE perfil(perfil_id uuid,organization_id uuid,ativo boolean);
CREATE TABLE usuario_perfil(usuario_id uuid,perfil_id uuid,organization_id uuid);
CREATE TABLE perfil_escopo(perfil_id uuid,organization_id uuid,tipo_escopo text,referencia_id uuid);
CREATE TABLE usuario_escopo(usuario_id uuid,organization_id uuid,tipo_escopo text,escopo_referencia_id uuid,herda_permissoes boolean);
CREATE TABLE departments(dept_id uuid,organization_id uuid);
CREATE TABLE sectors(set_id uuid,dept_id uuid,organization_id uuid);
CREATE TABLE folders(past_id uuid,past_id_pai uuid,set_id uuid,organization_id uuid,past_in_ativa boolean);
CREATE TABLE ged_documents(id uuid,organization_id uuid,past_id uuid,folder_id uuid,owner_id uuid,created_by uuid,status text,created_at timestamptz);
CREATE TABLE ged_document_versions(id uuid,document_id uuid,organization_id uuid);
CREATE FUNCTION public.get_user_org_id(uid uuid) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT organization_id FROM profiles WHERE id=uid $$;
CREATE FUNCTION public.has_role(uid uuid,r text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=uid AND role=r) $$;
CREATE FUNCTION public.has_role_in_org(uid uuid,r text,o uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=uid AND role=r AND organization_id=o) $$;
CREATE FUNCTION public._ged_is_backend() RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
CREATE FUNCTION public.create_document_share(p_document_id uuid,p_expires_at timestamptz,p_max_downloads integer,p_password text) RETURNS uuid LANGUAGE plpgsql AS $$
BEGIN
 RETURN p_document_id;
END $$;
CREATE FUNCTION public.sign_document_adhoc(p_documento_id uuid,p_versao_id uuid,p_hash text,p_certificado jsonb,p_intent text) RETURNS uuid LANGUAGE plpgsql AS $$
BEGIN
 RETURN p_documento_id;
END $$;
CREATE FUNCTION public.dashboard_indicators(p_org_id uuid,p_start_date date,p_end_date date) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE n int; BEGIN
 SELECT count(*) INTO n FROM public.ged_documents WHERE organization_id = p_org_id AND status <> 'deleted';
 RETURN jsonb_build_object('total_docs',n); END $$;
INSERT INTO profiles VALUES ('${alex}','${org}'),('${paula}','${org}'),('${admin}','${org}'),('${foreign}','${other}');
INSERT INTO user_roles VALUES ('${alex}','user','${org}'),('${paula}','user','${org}'),('${admin}','org_admin','${org}'),('${foreign}','user','${other}');
INSERT INTO perfil VALUES ('${profile}','${org}',true);
INSERT INTO usuario_perfil VALUES ('${alex}','${profile}','${org}'),('${paula}','${profile}','${org}');
INSERT INTO departments VALUES ('${cnd}','${org}'),('${rh}','${org}');
INSERT INTO sectors VALUES ('${sector}','${cnd}','${org}'),('${rhSector}','${rh}','${org}');
INSERT INTO folders VALUES ('${folder}',null,'${sector}','${org}',true),('${child}','${folder}',null,'${org}',true),('${rhFolder}',null,'${rhSector}','${org}',true);
INSERT INTO ged_documents VALUES ('${doc}','${org}','${child}','${rhFolder}','${alex}','${alex}','active',now()),('${rhDoc}','${org}','${rhFolder}','${rhFolder}','${alex}','${alex}','active',now());
INSERT INTO ged_document_versions VALUES ('${id(71)}','${doc}','${org}'),('${id(72)}','${rhDoc}','${org}');
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY; ALTER TABLE sectors ENABLE ROW LEVEL SECURITY; ALTER TABLE folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE ged_documents ENABLE ROW LEVEL SECURITY; ALTER TABLE ged_document_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY existing ON departments FOR SELECT TO authenticated USING (organization_id=get_user_org_id(auth.uid()));
CREATE POLICY existing ON sectors FOR SELECT TO authenticated USING (organization_id=get_user_org_id(auth.uid()));
CREATE POLICY existing ON folders FOR SELECT TO authenticated USING (organization_id=get_user_org_id(auth.uid()));
CREATE POLICY existing ON ged_documents FOR ALL TO authenticated USING (organization_id=get_user_org_id(auth.uid())) WITH CHECK (organization_id=get_user_org_id(auth.uid()));
CREATE POLICY existing ON ged_document_versions FOR ALL TO authenticated USING (organization_id=get_user_org_id(auth.uid())) WITH CHECK (organization_id=get_user_org_id(auth.uid()));
`);
await db.exec(readFileSync(file,"utf8"));
const directActions = readdirSync(root).find(name => name.endsWith("_ged_scope_direct_actions.sql"));
if (!directActions) throw new Error("Migration das ações diretas não encontrada");
await db.exec(readFileSync(new URL(directActions, root),"utf8"));
async function as(uid,sql) {
 await db.exec(`RESET ROLE; SELECT set_config('test.uid','${uid ?? ""}',false); SET ROLE authenticated;`);
 return (await db.query(sql)).rows;
}
async function owner(sql) { await db.exec("RESET ROLE"); await db.exec(sql); }
let pass=0;
async function test(name,fn) { await fn(); pass++; console.log("PASS",name); }
await owner(`INSERT INTO usuario_escopo VALUES ('${alex}','${org}','DEPARTAMENTO','${cnd}',true)`);
await test("Alexandre vê apenas CND, seus setores e suas subpastas",async()=>{
 assert.deepEqual(await as(alex,"SELECT dept_id FROM departments"),[{dept_id:cnd}]);
 assert.deepEqual(await as(alex,"SELECT set_id FROM sectors"),[{set_id:sector}]);
 assert.deepEqual(await as(alex,"SELECT past_id FROM folders ORDER BY past_id"),[{past_id:folder},{past_id:child}]);
});
await test("A restrição individual não altera Paula",async()=>{ assert.equal((await as(paula,"SELECT past_id FROM folders")).length,3); });
await test("Administradores continuam vendo toda a organização",async()=>{ assert.equal((await as(admin,"SELECT past_id FROM folders")).length,3); });
await test("Outra organização não lê estrutura nem documentos",async()=>{ assert.equal((await as(foreign,"SELECT past_id FROM folders")).length,0); assert.equal((await as(foreign,"SELECT id FROM ged_documents")).length,0); });
await test("Documentos usam past_id atual, inclusive após mudança de pasta",async()=>{ assert.deepEqual(await as(alex,"SELECT id FROM ged_documents"),[{id:doc}]); });
await test("Ser criador não permite contornar restrição individual",async()=>{ assert.equal((await as(alex,`SELECT id FROM ged_documents WHERE id='${rhDoc}'`)).length,0); });
await test("Versões e downloads dependem do escopo do documento",async()=>{ assert.deepEqual(await as(alex,"SELECT document_id FROM ged_document_versions"),[{document_id:doc}]); });
await test("Ações de documentos fora de CND são negadas",async()=>{ await assert.rejects(as(alex,`SELECT _ged_assert_doc('${rhDoc}')`),/Documento não encontrado/); });
await test("Novo compartilhamento fora de CND é negado",async()=>{ await assert.rejects(as(alex,`SELECT create_document_share('${rhDoc}',null,null,null)`),/Documento não encontrado/); });
await test("Assinatura avulsa fora de CND é negada",async()=>{ await assert.rejects(as(alex,`SELECT sign_document_adhoc('${rhDoc}',null,null,null,null)`),/Documento não encontrado/); });
await test("Documento próprio fora de CND não pode ser editado",async()=>{ assert.equal((await as(alex,`UPDATE ged_documents SET status='changed' WHERE id='${rhDoc}' RETURNING id`)).length,0); });
await test("Não pode mover documento permitido para RH",async()=>{ await assert.rejects(as(alex,`UPDATE ged_documents SET past_id='${rhFolder}' WHERE id='${doc}'`),/row-level security/); });
await test("Indicadores respeitam CND",async()=>{ assert.equal((await as(alex,`SELECT dashboard_indicators('${org}',current_date,current_date) AS data`))[0].data.total_docs,1); });
await test("Escopo individual prevalece sobre perfil mais abrangente",async()=>{
 await owner(`INSERT INTO perfil_escopo VALUES ('${profile}','${org}','DEPARTAMENTO','${rh}')`);
 assert.deepEqual(await as(alex,"SELECT dept_id FROM departments"),[{dept_id:cnd}]);
 assert.deepEqual(await as(paula,"SELECT dept_id FROM departments"),[{dept_id:rh}]);
});
await test("Escopo direto sem herança não libera subpastas",async()=>{
 await owner(`UPDATE usuario_escopo SET tipo_escopo='PASTA',escopo_referencia_id='${folder}',herda_permissoes=false`);
 assert.deepEqual(await as(alex,"SELECT past_id FROM folders"),[{past_id:folder}]);
});
await test("Pasta filha mostra ancestrais só para navegação, não seus documentos",async()=>{
 await owner(`UPDATE usuario_escopo SET escopo_referencia_id='${child}',herda_permissoes=true`);
 assert.deepEqual(await as(alex,"SELECT past_id FROM folders ORDER BY past_id"),[{past_id:folder},{past_id:child}]);
 assert.equal((await as(alex,`SELECT ged_structure_in_scope('${org}','PASTA','${folder}',false) AS allowed`))[0].allowed,false);
});
await test("Documento sem pasta não escapa do escopo",async()=>{ assert.equal((await as(alex,`SELECT ged_structure_in_scope('${org}','PASTA',null,false) AS allowed`))[0].allowed,false); });
await test("Escopo de outra organização não pode liberar seus documentos",async()=>{ assert.equal((await as(alex,`SELECT ged_structure_in_scope('${other}','PASTA','${rhFolder}',false) AS allowed`))[0].allowed,false); });
await test("Ciclos de pastas não causam recursão infinita",async()=>{
 await owner(`UPDATE folders SET past_id_pai='${child}' WHERE past_id='${folder}'`);
 assert.equal((await as(alex,"SELECT past_id FROM folders")).length,2);
});
await test("Anônimo não pode chamar os auxiliares privilegiados",async()=>{
 await db.exec("RESET ROLE; SET ROLE anon");
 await assert.rejects(db.query("SELECT ged_my_structure_scopes()"),/permission denied/);
});
await db.close(); console.log(`${pass} testes passaram`);