import { beforeEach, describe, expect, it, mock } from "bun:test";
import { isPasswordExpired } from "../src/utils/password-validation";

interface TestProfile {
  must_reset_password: boolean;
  password_updated_at: string;
}

let profile: TestProfile;
let profileError = false;
let missingProfile = false;
let handler: ((request: Request) => Promise<Response>) | undefined;

// Exercise the real handler without touching a real user's password.
mock.module("../supabase/functions/_shared/auth.ts", () => ({
  adminClient: () => ({
    auth: { admin: { updateUserById: async () => ({ error: null }) } },
    from: (table: string) => {
      if (table === "user_audit_log") {
        return { insert: async () => ({ error: null }) };
      }
      return {
        update: (values: Partial<TestProfile>) => ({
          eq: () => ({
            select: () => ({
              single: async () => {
                if (profileError || missingProfile) return { data: null, error: { code: "test_error" } };
                profile = { ...profile, ...values };
                return { data: profile, error: null };
              },
            }),
            then: (resolve: (value: { error: null }) => void) => {
              profile = { ...profile, ...values };
              resolve({ error: null });
            },
          }),
        }),
      };
    },
  }),
  requireCaller: async () => ({ isSuperAdmin: true, userId: "admin", orgId: null }),
  corsHeaders: {},
  UUID_RE: /^[0-9a-f-]{36}$/,
  HttpError: class extends Error {},
  json: (body: unknown, status = 200) => Response.json(body, { status }),
  handleError: () => Response.json({ error: "Falha" }, { status: 500 }),
}));

(globalThis as unknown as { Deno: { serve: (callback: typeof handler) => void } }).Deno = {
  serve: (callback) => { handler = callback; },
};
await import("../supabase/functions/reset-org-user-password/index.ts");

async function reset(mustResetOnLogin: boolean): Promise<Response> {
  if (!handler) throw new Error("Handler não registrado");
  return handler(new Request("http://localhost/reset", {
    method: "POST",
    body: JSON.stringify({
      userId: "00000000-0000-4000-8000-000000000001",
      newPassword: "test-only-value",
      mustResetOnLogin,
    }),
  }));
}

beforeEach(() => {
  profile = { must_reset_password: true, password_updated_at: "2020-01-01T00:00:00.000Z" };
  profileError = false;
  missingProfile = false;
});

describe("redefinição administrativa", () => {
  it("não exige outra troca quando a opção está desmarcada, mesmo com a senha antiga vencida", async () => {
    const response = await reset(false);
    expect(response.status).toBe(200);
    expect(profile.must_reset_password).toBe(false);
    expect(isPasswordExpired(profile.password_updated_at)).toBe(false);
  });

  it("exige a troca quando a opção está marcada", async () => {
    const response = await reset(true);
    expect(response.status).toBe(200);
    expect(profile.must_reset_password).toBe(true);
  });

  it("não informa sucesso quando a atualização do perfil falha", async () => {
    profileError = true;
    expect((await reset(false)).status).toBe(500);
  });

  it("não informa sucesso quando o perfil não existe", async () => {
    missingProfile = true;
    expect((await reset(false)).status).toBe(500);
  });
});