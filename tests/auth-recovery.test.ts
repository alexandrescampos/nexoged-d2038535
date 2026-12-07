import { describe, expect, it } from "bun:test";
import { getRecoveryDestination, hasRecoveryCredentials } from "../src/utils/auth-recovery";

describe("retorno do link de recuperação", () => {
  it("reconhece uma sessão de recuperação no hash", () => {
    expect(hasRecoveryCredentials("", "#access_token=token&type=recovery")).toBe(true);
  });

  it("reconhece o código PKCE na query string", () => {
    expect(hasRecoveryCredentials("?code=codigo-pkce", "")).toBe(true);
  });

  it("não trata erros de conta ou links expirados como uma sessão válida", () => {
    expect(hasRecoveryCredentials("?error=account_disabled", "")).toBe(false);
    expect(hasRecoveryCredentials("", "#error=access_denied&error_code=otp_expired")).toBe(false);
  });

  it("preserva query string e hash ao abrir a redefinição", () => {
    expect(getRecoveryDestination("?code=codigo-pkce", "#type=recovery")).toBe(
      "/reset-password?code=codigo-pkce#type=recovery",
    );
  });
});
