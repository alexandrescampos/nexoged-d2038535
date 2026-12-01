import { supabase } from "@/integrations/supabase/client";

/**
 * Otimização de tráfego (fase 1).
 *
 * Os arquivos do GED nunca são sobrescritos: cada versão grava um caminho novo.
 * Por isso podem ser servidos com cache longo, e o mesmo link assinado é reaproveitado
 * enquanto válido. Reabrir um documento passa a vir do cache do navegador, sem novo download.
 */

/** Cache de 1 ano para objetos imutáveis (cada versão tem caminho próprio). */
export const IMMUTABLE_CACHE_CONTROL = "31536000";

const BUCKET = "ged_files";
const SIGNED_URL_TTL_SECONDS = 3600;
/** Margem para não entregar um link que expira enquanto o arquivo é aberto. */
const SAFETY_MARGIN_MS = 5 * 60 * 1000;

const cache = new Map<string, { url: string; expiresAt: number }>();

/**
 * Link assinado para leitura, reaproveitado enquanto válido.
 * O mesmo URL permite que o navegador use o cache HTTP em vez de baixar de novo.
 */
export async function getCachedSignedUrl(filePath: string): Promise<string> {
  const hit = cache.get(filePath);
  if (hit && hit.expiresAt - SAFETY_MARGIN_MS > Date.now()) return hit.url;

  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(filePath, SIGNED_URL_TTL_SECONDS);
  if (error) throw error;

  cache.set(filePath, { url: data.signedUrl, expiresAt: Date.now() + SIGNED_URL_TTL_SECONDS * 1000 });
  return data.signedUrl;
}

/** Limpa os links em cache (ex.: ao sair da conta). */
export function clearSignedUrlCache(): void {
  cache.clear();
}
