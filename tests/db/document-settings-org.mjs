// Run the actual migration against PostgreSQL with real RLS roles.
// Usage: node tests/db/document-settings-org.mjs
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const db = new PGlite();
const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const org = id(1), otherOrg = id(2), paula = id(11), alan = id(12), member = id(13), outsider = id(21);
const list = id(31), field = id(41), item = id(51), otherList = id(32);
await db.exec(`
  CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role BYPASSRLS;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
  GRANT USAGE ON SCHEMA auth TO authenticated, anon;
  CREATE TABLE organizations(id uuid PRIMARY KEY);
  CREATE TABLE profiles(id uuid PRIMARY KEY, organization_id uuid);
  CREATE TABLE user_roles(user_id uuid, role text, organization_id uuid);
  CREATE FUNCTION public.get_user_org_id(uid uuid) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public
    AS $$ SELECT organization_id FROM profiles WHERE id=uid $$;
  CREATE FUNCTION public.has_role_in_org(uid uuid, requested_role text, org_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public
    AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=uid AND role=requested_role AND organization_id=org_id) $$;
  CREATE TABLE lists(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, user_id uuid DEFAULT auth.uid() NOT NULL);
  CREATE TABLE custom_fields(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, user_id uuid DEFAULT auth.uid() NOT NULL,
    list_id uuid REFERENCES lists(id) ON DELETE SET NULL);
  CREATE TABLE list_items(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), list_id uuid REFERENCES lists(id) ON DELETE CASCADE, value text);
  ALTER TABLE lists ENABLE ROW LEVEL SECURITY; ALTER TABLE custom_fields ENABLE ROW LEVEL SECURITY; ALTER TABLE list_items ENABLE ROW LEVEL SECURITY;
  GRANT SELECT,INSERT,UPDATE,DELETE ON lists,custom_fields,list_items TO authenticated;
  CREATE POLICY "Users can manage their own lists" ON lists FOR ALL USING (user_id=auth.uid());
  CREATE POLICY "Users can manage their own custom fields" ON custom_fields FOR ALL TO authenticated USING (user_id=auth.uid());
  CREATE POLICY "Users can manage items of their lists" ON list_items FOR ALL USING (EXISTS(SELECT 1 FROM lists l WHERE l.id=list_id AND l.user_id=auth.uid()));
  INSERT INTO organizations VALUES ('${org}'),('${otherOrg}');
  INSERT INTO profiles VALUES ('${paula}','${org}'),('${alan}','${org}'),('${member}','${org}'),('${outsider}','${otherOrg}');
  INSERT INTO user_roles VALUES ('${paula}','org_admin','${org}'),('${alan}','org_admin','${org}'),('${member}','user','${org}'),('${outsider}','org_admin','${otherOrg}');
  INSERT INTO lists VALUES ('${list}','Lista Paula','${paula}'),('${otherList}','Outra organização','${outsider}');
  INSERT INTO custom_fields VALUES ('${field}','Campo Paula','${paula}','${list}');
  INSERT INTO list_items VALUES ('${item}','${list}','Opção Paula');
`);
async function as(uid, sql) {
  await db.exec(`RESET ROLE; SELECT set_config('test.uid','${uid}',false); SET ROLE authenticated;`);
  return (await db.query(sql)).rows;
}
// Reproduce the pre-fix visibility failure.
assert.equal((await as(alan, "SELECT id FROM custom_fields")).length, 0);
await db.exec("RESET ROLE");
await db.exec(readFileSync(new URL("../../drizzle/migrations/0003_document_settings_org_scope.sql", import.meta.url), "utf8"));
let passed = 0;
async function test(name, fn) { await fn(); passed++; console.log(`PASS ${name}`); }
for (const [table, rowId] of [["custom_fields", field], ["lists", list], ["list_items", item]]) {
  await test(`Alan e Paula leem o mesmo cadastro em ${table}`, async () => {
    const paulaRows = await as(paula, `SELECT id FROM ${table} ORDER BY id`);
    assert.deepEqual(await as(alan, `SELECT id FROM ${table} ORDER BY id`), paulaRows);
    assert.deepEqual(paulaRows, [{ id: rowId }]);
  });
  await test(`Outra organização não lê o cadastro de Paula em ${table}`, async () => {
    assert.equal((await as(outsider, `SELECT id FROM ${table} WHERE id='${rowId}'`)).length, 0);
  });
  await test(`Membro pode ler ${table} para preencher documentos`, async () => {
    assert.deepEqual(await as(member, `SELECT id FROM ${table} WHERE id='${rowId}'`), [{ id: rowId }]);
  });
}
await test("Alan altera um campo criado por Paula", async () => {
  assert.deepEqual(await as(alan, `UPDATE custom_fields SET name='Campo atualizado' WHERE id='${field}' RETURNING name`), [{ name: "Campo atualizado" }]);
  assert.equal((await as(paula, `SELECT name FROM custom_fields WHERE id='${field}'`))[0].name, "Campo atualizado");
});
await test("Membro não altera configurações", async () => {
  assert.equal((await as(member, `UPDATE custom_fields SET name='indevido' WHERE id='${field}' RETURNING id`)).length, 0);
});
await test("Alan cria campo com organização e criador derivados da sessão", async () => {
  const rows = await as(alan, "INSERT INTO custom_fields(name) VALUES ('Campo Alan') RETURNING organization_id,user_id");
  assert.deepEqual(rows, [{ organization_id: org, user_id: alan }]);
});
await test("Alan não cria campo em outra organização", async () => {
  await assert.rejects(as(alan, `INSERT INTO custom_fields(name,organization_id) VALUES ('indevido','${otherOrg}')`), /row-level security/);
});
await test("Alan não forja o criador", async () => {
  await assert.rejects(as(alan, `INSERT INTO custom_fields(name,user_id) VALUES ('indevido','${paula}')`), /row-level security/);
});
await test("Alan não associa uma lista de outra organização", async () => {
  await assert.rejects(as(alan, `INSERT INTO custom_fields(name,list_id) VALUES ('indevido','${otherList}')`), /foreign key/);
});
await test("Alan não move cadastro para outra organização", async () => {
  await assert.rejects(as(alan, `UPDATE custom_fields SET organization_id='${otherOrg}' WHERE id='${field}'`), /row-level security/);
});
await test("Alan pode alterar opções de uma lista criada por Paula", async () => {
  assert.deepEqual(await as(alan, `UPDATE list_items SET value='Opção atualizada' WHERE id='${item}' RETURNING value`), [{ value: "Opção atualizada" }]);
});
await test("Excluir lista mantém campo e remove apenas seu vínculo", async () => {
  await as(alan, `DELETE FROM lists WHERE id='${list}'`);
  assert.deepEqual(await as(paula, `SELECT list_id FROM custom_fields WHERE id='${field}'`), [{ list_id: null }]);
});
await test("A organização continua fixa quando o criador muda de organização", async () => {
  await db.exec(`RESET ROLE; UPDATE profiles SET organization_id='${otherOrg}' WHERE id='${paula}';`);
  assert.deepEqual(await as(alan, `SELECT id FROM custom_fields WHERE id='${field}'`), [{ id: field }]);
  assert.equal((await as(paula, `SELECT id FROM custom_fields WHERE id='${field}'`)).length, 0);
});
await db.close();
console.log(`${passed} testes passaram`);