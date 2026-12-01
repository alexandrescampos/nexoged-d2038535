# Pareceres de auditoria — Nexo GED

| Data | Escopo | Status | Arquivo |
|---|---|---|---|
| 2026-12-01 | NSQ-001 geral (1ª auditoria) | NÃO CONFORME — 5 S0, 6 S1, 13 S2 | [2026-12-01-nsq001-geral.md](2026-12-01-nsq001-geral.md) |

## Rodada de correções 2026-12-01 (aguardando publicação e reauditoria)

| Achado | Correção | Onde |
|---|---|---|
| GED-NSQ-001 | `trigger_ocr_queue` sem chave embutida; cron usa segredo `ocr_cron_secret` do Vault (header `x-cron-secret`); REVOKE de anon/authenticated. **Rotação da secret key pendente (usuário).** | `20261201200000_nsq001_s0_seguranca.sql`, `process-document-ocr` |
| GED-NSQ-002 | JWT obrigatório; super_admin ou org_admin da mesma org; nunca redefine super_admin; erros genéricos; auditoria | `reset-org-user-password` |
| GED-NSQ-003 | Chamador validado antes de criar a conta; papéis só `user`/`org_admin`; vínculos conferidos na org; limite do plano; rollback da conta | `create-org-user` |
| GED-NSQ-004 | `WITH CHECK` no UPDATE próprio; `protect_profile_fields` reescrita (a versão anterior liberava todos, pois `current_user` em SECURITY DEFINER é sempre `postgres`); `has_role` restrito à org do perfil | migration S0 |
| GED-NSQ-005 | INSERT/UPDATE direto revogados (só RPC); policies com validação do documento; links cruzados existentes revogados | migration S0 |
| GED-NSQ-006 | Checagem de usuário/org/papel/assinante em 11 RPCs; sem EXECUTE para anon; caminho de arquivo amarrado ao documento | `20261201200100_nsq001_s1_rpcs_autorizacao.sql` |
| GED-NSQ-007 | OCR e processamento exigem JWT + documento visível pela RLS; versão amarrada ao documento; fila só via cron; limites de tamanho; compressão só da versão recém-enviada pelo próprio usuário | `process-document`, `process-document-ocr` |
| GED-NSQ-008 | Triggers validam org em `documento_usuario_autorizado` e `usuario_perfil`; autorizações cruzadas existentes removidas | migration S1 |
| GED-NSQ-009 | Assinador desktop e workflow de build removidos do repositório. **Releases já publicadas no GitHub continuam lá (remover manualmente).** | `signer-desktop/`, `.github/workflows/` |

Evidência: `tests/db/isolamento-tenant.mjs` — 34/34 testes passando em Postgres (PGlite) com as duas migrations; `deno check` limpo nas funções alteradas.
Pendente: GED-NSQ-010 e 011 (S1 de processo) e S2 em diante.
