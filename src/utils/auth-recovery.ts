/**
 * Identifica retornos de autenticação que precisam abrir a redefinição de senha.
 * O fluxo implícito usa o hash; o fluxo PKCE usa `code` na query string.
 */
export function hasRecoveryCredentials(search: string, hash: string): boolean {
  const callbackParams = `${search}${hash}`;
  const hasAuthError = /(?:^|[?&#])error(?:=|_)/.test(callbackParams);

  if (hasAuthError) return false;

  return /(?:^|[?&#])(?:type=recovery|access_token=[^&#]+|code=[^&#]+)(?:&|$)/.test(
    callbackParams,
  );
}

/** Mantém os parâmetros para que o cliente de autenticação conclua a troca do token. */
export function getRecoveryDestination(search: string, hash: string): string {
  return `/reset-password${search}${hash}`;
}
