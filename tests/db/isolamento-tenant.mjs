// Teste de isolamento entre organizações (NSQ-001 GED-NSQ-004/005/006/008/001).
// Executa migrations num Postgres real (PGlite) sobre um esquema-stub gerado de src/integrations/supabase/types.ts.
// Uso: npm i -D @electric-sql/pglite && node tests/db/isolamento-tenant.mjs supabase/migrations/20261201200000_nsq001_s0_seguranca.sql supabase/migrations/20261201200100_nsq001_s1_rpcs_autorizacao.sql
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";

import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..").split(path.sep).join("/");
const types = fs.readFileSync(`${ROOT}/src/integrations/supabase/types.ts`, "utf8").split("\r\n").join("\n");
const migs = process.argv.slice(2);

// ---------- esquema-stub a partir de types.ts ----------
const enumBlock = types.slice(types.indexOf("    Enums: {"), types.indexOf("    CompositeTypes: {"));
const enums = {};
for (const m of enumBlock.matchAll(/^      (\w+):([\s\S]*?)(?=^      \w+:|^    })/gm)) {
  enums[m[1]] = [...m[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}
const tablesBlock = types.slice(types.indexOf("    Tables: {"), types.indexOf("    Views: {"));
const tables = {};
for (const m of tablesBlock.matchAll(/^      (\w+): \{\n        Row: \{\n([\s\S]*?)\n        \}/gm)) {
  const cols = [];
  for (const c of m[2].split("\n")) {
    const cm = c.match(/^\s+(\w+): (.+)$/);
    if (!cm) continue;
    const [, name, ts] = cm;
    let t = "text";
    const en = ts.match(/Enums"\]\["(\w+)"\]/);
    if (en) t = `public.${en[1]}`;
    else if (/\bboolean\b/.test(ts)) t = "boolean";
    else if (/\bnumber\b/.test(ts)) t = "numeric";
    else if (/\bJson\b/.test(ts)) t = "jsonb";
    else if (/string\[\]/.test(ts)) t = "text[]";
    else if (name === "id" || name.endsWith("_id") || name === "created_by" || name === "owner_id" || name === "approved_by") t = "uuid";
    else if (name.endsWith("_at") || name.endsWith("_em") || name === "agendado_para") t = "timestamptz";
    if (ts.includes("[]") && en) t += "[]";
    cols.push(`"${name}" ${t}`);
  }
  tables[m[1]] = cols;
}

let stub = `
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; CREATE SCHEMA vault; CREATE SCHEMA extensions; CREATE SCHEMA net;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.role', true), '') $$;
CREATE TABLE vault.secrets (id uuid DEFAULT gen_random_uuid(), name text UNIQUE, secret text);
CREATE VIEW vault.decrypted_secrets AS SELECT name, secret AS decrypted_secret FROM vault.secrets;
CREATE FUNCTION vault.create_secret(s text, n text) RETURNS uuid LANGUAGE sql AS $$ INSERT INTO vault.secrets(name, secret) VALUES (n, s) RETURNING id $$;
CREATE FUNCTION extensions.gen_random_bytes(n int) RETURNS bytea LANGUAGE sql AS $$ SELECT decode(md5(random()::text) || md5(random()::text), 'hex') $$;
CREATE TABLE net.calls (url text, headers jsonb, body jsonb);
CREATE FUNCTION net.http_post(url text, headers jsonb, body jsonb) RETURNS bigint LANGUAGE sql AS $$ INSERT INTO net.calls VALUES (url, headers, body); SELECT 1::bigint $$;
`;
for (const [name, vals] of Object.entries(enums)) {
  stub += `CREATE TYPE public.${name} AS ENUM (${vals.map((v) => `'${v}'`).join(",")});\n`;
}
for (const [name, cols] of Object.entries(tables)) {
  const fixed = cols.map((c) =>
    c === `"id" uuid` ? `"id" uuid DEFAULT gen_random_uuid()` :
    c === `"created_at" timestamptz` ? `"created_at" timestamptz DEFAULT now()` : c);
  stub += `CREATE TABLE public.${name} (${fixed.join(", ")});\n`;
}
stub += `
ALTER TABLE public.documento_ocr ADD UNIQUE (documento_id, versao_id);
CREATE FUNCTION public.get_user_org_id(_user_id uuid) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$ SELECT organization_id FROM public.profiles WHERE id = _user_id $$;
CREATE FUNCTION public.protect_profile_fields() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
CREATE TRIGGER protect_profile_fields_trigger BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();
`;

// definições-base atuais das RPCs (as migrations novas as substituem)
const db = new PGlite();
await db.exec(stub);
console.log(`stub: ${Object.keys(tables).length} tabelas, ${Object.keys(enums).length} enums`);

for (const f of migs) {
  try {
    await db.exec(fs.readFileSync(f, "utf8"));
    console.log(`MIGRATION OK  ${f.split("/").pop()}`);
  } catch (e) {
    console.log(`MIGRATION ERR ${f.split("/").pop()}: ${e.message}`);
    process.exit(1);
  }
}

// ---------- dados de teste ----------
const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const ORG_A = id(1), ORG_B = id(2);
const ADMIN_A = id(11), USER_A = id(12), USER_A2 = id(13), ADMIN_B = id(21), SUPER = id(99);
const DOC_A = id(101), DOC_B = id(201), VER_A = id(111), VER_B = id(211);
const ETAPA_B = id(301), ASS_A_FREE = id(401), ASS_A_PERFIL = id(402), PERFIL_A = id(501), PERFIL_B = id(502);
await db.exec(`
INSERT INTO organizations(id, name) VALUES ('${ORG_A}','A'),('${ORG_B}','B');
INSERT INTO profiles(id, organization_id, email, is_active, must_reset_password) VALUES
 ('${ADMIN_A}','${ORG_A}','aa@x',true,false),('${USER_A}','${ORG_A}','ua@x',true,false),
 ('${USER_A2}','${ORG_A}','ua2@x',true,false),('${ADMIN_B}','${ORG_B}','ab@x',true,false),('${SUPER}',NULL,'s@x',true,false);
INSERT INTO user_roles(user_id, role, organization_id) VALUES
 ('${ADMIN_A}','org_admin','${ORG_A}'),('${USER_A}','user','${ORG_A}'),('${USER_A2}','user','${ORG_A}'),
 ('${ADMIN_B}','org_admin','${ORG_B}'),('${SUPER}','super_admin',NULL),
 ('${USER_A2}','org_admin','${ORG_B}');
INSERT INTO ged_documents(id, organization_id, created_by, owner_id, title) VALUES
 ('${DOC_A}','${ORG_A}','${USER_A}','${USER_A}','doc A'),('${DOC_B}','${ORG_B}','${ADMIN_B}','${ADMIN_B}','doc B');
INSERT INTO ged_document_versions(id, document_id, organization_id, version_number, file_path, status) VALUES
 ('${VER_A}','${DOC_A}','${ORG_A}',1,'documents/${DOC_A}/v1_a.pdf','APROVADA'),
 ('${VER_B}','${DOC_B}','${ORG_B}',1,'documents/${DOC_B}/v1_b.pdf','APROVADA');
INSERT INTO perfil(perfil_id, organization_id, perfil_nome) VALUES ('${PERFIL_A}','${ORG_A}','pA'),('${PERFIL_B}','${ORG_B}','pB');
INSERT INTO documento_aprovacao(id, documento_id, organization_id, status, nome_etapa, ordem) VALUES ('${ETAPA_B}','${DOC_B}','${ORG_B}','PENDENTE','e',1);
INSERT INTO documento_assinatura(id, documento_id, organization_id, status, ordem, assinatura_obrigatoria, tipo_assinatura, perfil_assinante_id) VALUES
 ('${ASS_A_FREE}','${DOC_A}','${ORG_A}','PENDENTE',1,true,'SIMPLES',NULL),
 ('${ASS_A_PERFIL}','${DOC_A}','${ORG_A}','PENDENTE',2,true,'SIMPLES','${PERFIL_A}');
`);

let pass = 0, fail = 0;
async function as(uid, sql) {
  await db.exec(`SELECT set_config('test.uid', '${uid ?? ""}', false); SELECT set_config('test.role', '${uid ? "authenticated" : ""}', false);`);
  return db.query(sql);
}
async function expectOk(name, uid, sql) {
  try { await as(uid, sql); pass++; console.log(`  PASS ${name}`); }
  catch (e) { fail++; console.log(`  FAIL ${name}: ${e.message}`); }
}
async function expectErr(name, uid, sql, re) {
  try { await as(uid, sql); fail++; console.log(`  FAIL ${name}: deveria ter falhado`); }
  catch (e) {
    if (re && !re.test(e.message)) { fail++; console.log(`  FAIL ${name}: erro inesperado: ${e.message}`); }
    else { pass++; console.log(`  PASS ${name} (${e.message})`); }
  }
}
async function scalar(sql) { return Object.values((await db.query(sql)).rows[0])[0]; }
function check(name, cond, detail = "") {
  if (cond) { pass++; console.log(`  PASS ${name}`); } else { fail++; console.log(`  FAIL ${name} ${detail}`); }
}

console.log("\nGED-NSQ-004 perfil / has_role");
await as(ADMIN_A, `UPDATE profiles SET organization_id='${ORG_B}', email='x@y' WHERE id='${ADMIN_A}'`);
check("org_admin não troca a própria organização", (await scalar(`SELECT organization_id FROM profiles WHERE id='${ADMIN_A}'`)) === ORG_A);
check("org_admin não troca o próprio e-mail", (await scalar(`SELECT email FROM profiles WHERE id='${ADMIN_A}'`)) === "aa@x");
await as(USER_A, `UPDATE profiles SET organization_id='${ORG_B}', is_active=false WHERE id='${USER_A}'`);
check("usuário comum não troca a própria organização", (await scalar(`SELECT organization_id FROM profiles WHERE id='${USER_A}'`)) === ORG_A);
check("usuário comum não se inativa", (await scalar(`SELECT is_active FROM profiles WHERE id='${USER_A}'`)) === true);
await as(ADMIN_A, `UPDATE profiles SET is_active=false WHERE id='${USER_A2}'`);
check("org_admin inativa usuário da própria org", (await scalar(`SELECT is_active FROM profiles WHERE id='${USER_A2}'`)) === false);
await db.exec(`UPDATE profiles SET is_active=true WHERE id='${USER_A2}'`);
await as(SUPER, `UPDATE profiles SET organization_id='${ORG_B}' WHERE id='${USER_A2}'`);
check("super_admin move usuário de organização", (await scalar(`SELECT organization_id FROM profiles WHERE id='${USER_A2}'`)) === ORG_B);
await db.exec(`SELECT set_config('test.uid','',false); UPDATE profiles SET organization_id='${ORG_A}' WHERE id='${USER_A2}'`);
check("has_role: org_admin vale na própria org", (await scalar(`SELECT public.has_role('${ADMIN_A}','org_admin')`)) === true);
check("has_role: papel de outra org não vale", (await scalar(`SELECT public.has_role('${USER_A2}','org_admin')`)) === false);
check("has_role: super_admin global", (await scalar(`SELECT public.has_role('${SUPER}','super_admin')`)) === true);

console.log("\nGED-NSQ-006 RPCs");
await expectErr("org_admin A não arquiva doc de B", ADMIN_A, `SELECT public.archive_document('${DOC_B}')`, /não encontrado/);
await expectErr("org_admin A não aprova etapa de B", ADMIN_A, `SELECT public.approve_step('${ETAPA_B}', 'ok')`, /não encontrado/);
await expectErr("org_admin A não cancela versão de B", ADMIN_A, `SELECT public.cancel_document_version('${VER_B}', 'x')`, /não encontrado/);
await expectErr("org_admin A não restaura versão de B", ADMIN_A, `SELECT public.restore_document_version('${VER_B}')`, /não encontrado/);
await expectErr("org_admin A não enfileira OCR de B", ADMIN_A, `SELECT public.enqueue_document_ocr('${DOC_B}', NULL, 5)`, /não encontrado/);
await expectErr("OCR: versão de B com documento de A", USER_A, `SELECT public.enqueue_document_ocr('${DOC_A}', '${VER_B}', 5)`, /não pertence/);
await expectOk("OCR: versão do próprio documento", USER_A, `SELECT public.enqueue_document_ocr('${DOC_A}', '${VER_A}', 5)`);
await expectErr("nova versão apontando para arquivo de B", USER_A,
  `SELECT public.create_document_version('${DOC_A}','minor','x','documents/${DOC_B}/v1_b.pdf','b.pdf',1,'application/pdf')`, /Caminho/);
await expectOk("nova versão com caminho do próprio documento", USER_A,
  `SELECT public.create_document_version('${DOC_A}','minor','x','${ORG_A}/${DOC_A}/1_a.pdf','a.pdf',1,'application/pdf')`);
await expectErr("membro não-dono não arquiva", USER_A2, `SELECT public.archive_document('${DOC_A}')`, /Acesso negado/);
await expectErr("assinatura de perfil alheio", USER_A, `SELECT public.sign_document('${ASS_A_PERFIL}','SIMPLES')`, /perfil assinante/);
await db.exec(`INSERT INTO usuario_perfil(usuario_id, perfil_id) VALUES ('${USER_A}','${PERFIL_A}')`);
await expectOk("assinatura pelo membro do perfil", USER_A, `SELECT public.sign_document('${ASS_A_PERFIL}','SIMPLES')`);
check("assinatura registrada com o assinante", (await scalar(`SELECT assinante_id FROM documento_assinatura WHERE id='${ASS_A_PERFIL}'`)) === USER_A);
await expectOk("org_admin A arquiva doc da própria org", ADMIN_A, `SELECT public.archive_document('${DOC_A}')`);

console.log("\nGED-NSQ-008 autorização individual / perfis");
await expectErr("autorizar usuário de A em doc de B", ADMIN_A,
  `INSERT INTO documento_usuario_autorizado(documento_id, usuario_id) VALUES ('${DOC_B}','${USER_A}')`, /mesma organização/);
await expectOk("autorizar usuário de A em doc de A", ADMIN_A,
  `INSERT INTO documento_usuario_autorizado(documento_id, usuario_id) VALUES ('${DOC_A}','${USER_A2}')`);
await expectErr("vincular usuário de A a perfil de B", ADMIN_A,
  `INSERT INTO usuario_perfil(usuario_id, perfil_id) VALUES ('${USER_A2}','${PERFIL_B}')`, /mesma organização/);

console.log("\nGED-NSQ-001 fila de OCR");
await db.exec(`SELECT set_config('test.uid','',false); SELECT set_config('test.role','',false); SELECT public.trigger_ocr_queue();`);
const call = (await db.query(`SELECT headers FROM net.calls ORDER BY 1 LIMIT 1`)).rows[0];
check("cron envia x-cron-secret do Vault", call && typeof call.headers["x-cron-secret"] === "string" && call.headers["x-cron-secret"].length === 64);
check("cron não envia mais Authorization", call && !("Authorization" in call.headers));
check("nenhum sb_secret_ no corpo da função", !(await scalar(`SELECT prosrc FROM pg_proc WHERE proname='trigger_ocr_queue'`)).includes("sb_secret_"));
check("anon sem EXECUTE em trigger_ocr_queue", (await scalar(`SELECT has_function_privilege('anon','public.trigger_ocr_queue()','EXECUTE')`)) === false);
check("authenticated sem EXECUTE em ocr_cron_secret", (await scalar(`SELECT has_function_privilege('authenticated','public.ocr_cron_secret()','EXECUTE')`)) === false);
check("anon sem EXECUTE em sign_document", (await scalar(`SELECT has_function_privilege('anon','public.sign_document(uuid,public.tipo_assinatura,text,jsonb)','EXECUTE')`)) === false);

console.log("\nGED-NSQ-005 links públicos");
check("authenticated sem INSERT direto em ged_document_shares", (await scalar(`SELECT has_table_privilege('authenticated','public.ged_document_shares','INSERT')`)) === false);
check("authenticated sem UPDATE direto em ged_document_shares", (await scalar(`SELECT has_table_privilege('authenticated','public.ged_document_shares','UPDATE')`)) === false);

console.log(`\nRESULTADO: ${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
