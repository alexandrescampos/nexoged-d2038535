// Teste da fila de OCR (otimização de custo, fase 1): o cron só chama a edge function com item pendente.
// Executa migrations num Postgres real (PGlite) sobre um esquema-stub gerado de src/integrations/supabase/types.ts.
// Uso: npm i -D @electric-sql/pglite && node tests/db/fila-ocr.mjs supabase/migrations/20261201200000_nsq001_s0_seguranca.sql supabase/migrations/20261201200100_nsq001_s1_rpcs_autorizacao.sql supabase/migrations/20261202120000_otimiza_fila_ocr.sql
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

// ---------- testes da fila de OCR (migration de otimização) ----------
let pass = 0, fail = 0;
function check(name, cond, detail = "") {
  if (cond) { pass++; console.log(`  PASS ${name}`); } else { fail++; console.log(`  FAIL ${name} ${detail}`); }
}
const count = async () => Number((await db.query(`SELECT count(*)::int AS n FROM net.calls`)).rows[0].n);
const ORG = "00000000-0000-0000-0000-000000000001", DOC = "00000000-0000-0000-0000-000000000101";
await db.exec(`INSERT INTO organizations(id, name) VALUES ('${ORG}','A');
INSERT INTO ged_documents(id, organization_id, title) VALUES ('${DOC}','${ORG}','d');
DELETE FROM net.calls;`);

await db.exec(`SELECT public.trigger_ocr_queue()`);
check("fila vazia: não chama a edge function", (await count()) === 0);

await db.exec(`INSERT INTO documento_ocr_fila(documento_id, organization_id, status, prioridade, agendado_para, tentativas)
  VALUES ('${DOC}','${ORG}','pendente',5, now() + interval '10 minutes', 0)`);
await db.exec(`SELECT public.trigger_ocr_queue()`);
check("item agendado para o futuro: não chama", (await count()) === 0);

await db.exec(`UPDATE documento_ocr_fila SET agendado_para = now() - interval '1 second'`);
await db.exec(`SELECT public.trigger_ocr_queue()`);
check("item pendente: chama uma vez", (await count()) === 1);

await db.exec(`DELETE FROM net.calls; UPDATE documento_ocr_fila SET status='processando', iniciado_em = now() - interval '20 minutes', tentativas = 0`);
await db.exec(`SELECT public.trigger_ocr_queue()`);
const r = (await db.query(`SELECT status, tentativas FROM documento_ocr_fila`)).rows[0];
check("item preso há 20 min volta para pendente", r.status === "pendente" && Number(r.tentativas) === 1, JSON.stringify(r));
check("e é processado na mesma rodada", (await count()) === 1);

await db.exec(`DELETE FROM net.calls; UPDATE documento_ocr_fila SET status='processando', iniciado_em = now() - interval '20 minutes', tentativas = 3`);
await db.exec(`SELECT public.trigger_ocr_queue()`);
check("após 3 tentativas não volta mais (sem laço infinito)", (await db.query(`SELECT status FROM documento_ocr_fila`)).rows[0].status === "processando" && (await count()) === 0);

await db.exec(`DELETE FROM net.calls; UPDATE documento_ocr_fila SET status='processando', iniciado_em = now() - interval '2 minutes', tentativas = 0`);
await db.exec(`SELECT public.trigger_ocr_queue()`);
check("item em processamento recente não é tocado", (await db.query(`SELECT status FROM documento_ocr_fila`)).rows[0].status === "processando" && (await count()) === 0);

check("índice parcial criado", (await db.query(`SELECT 1 FROM pg_indexes WHERE indexname='idx_ocr_fila_pendente'`)).rows.length === 1);
check("anon sem EXECUTE", (await db.query(`SELECT has_function_privilege('anon','public.trigger_ocr_queue()','EXECUTE') AS x`)).rows[0].x === false);

console.log(`\nRESULTADO: ${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
