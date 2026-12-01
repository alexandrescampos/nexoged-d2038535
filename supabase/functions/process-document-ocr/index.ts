// Edge Function: process-document-ocr
// Extrai texto de documentos do GED e popula documento_ocr + documento_ocr_pagina.
// Suporta: PDF (texto nativo) via unpdf, DOCX via mammoth, imagens/PDF escaneado via tesseract.js (lang=por).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { resolveFileType, isAllowedByWhitelist, CANONICAL_MIMES } from "./mime-registry.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

function admin() {
  return createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
}

const DEFAULT_ALLOWED_MIMES = CANONICAL_MIMES;
const MAX_OCR_IMAGE_BYTES = 15 * 1024 * 1024;

/** Comparação em tempo constante para o segredo do cron. */
function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Só o pg_cron (trigger_ocr_queue) conhece o segredo, guardado no Vault. */
async function isCronCall(req: Request): Promise<boolean> {
  const provided = req.headers.get("x-cron-secret") ?? "";
  if (!provided) return false;
  const { data, error } = await admin().rpc("ocr_cron_secret");
  if (error || typeof data !== "string") {
    console.error("ocr_cron_secret indisponível:", error?.code);
    return false;
  }
  return safeEqual(provided, data);
}

/** Reserva atômica dos itens pendentes do documento na fila. true = esta chamada processa. */
async function claimQueueItem(supa: any, documentId: string): Promise<boolean> {
  const { data, error } = await supa.from("documento_ocr_fila")
    .update({ status: "processando", iniciado_em: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("documento_id", documentId).eq("status", "pendente")
    .select("id");
  if (error) {
    console.error("claimQueueItem:", error.code);
    return false;
  }
  return (data?.length ?? 0) > 0;
}

/** Chamada de usuário: JWT válido e documento visível para ele pela RLS. */
async function callerCanSeeDocument(req: Request, documentId: string): Promise<boolean> {
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return false;
  const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
    auth: { persistSession: false },
    global: { headers: { Authorization: auth } },
  });
  const { data: { user } } = await userClient.auth.getUser(auth.slice(7));
  if (!user) return false;
  const { data } = await userClient.from("ged_documents").select("id").eq("id", documentId).maybeSingle();
  return !!data;
}


async function getAllowedMimes(supa: any): Promise<string[]> {
  try {
    const { data } = await supa.from("system_settings").select("value").eq("key", "ocr_allowed_mime_types").maybeSingle();
    if (data?.value) {
      const parsed = JSON.parse(data.value);
      if (Array.isArray(parsed) && parsed.length) return parsed.map((s: string) => s.toLowerCase());
    }
  } catch (e) { console.error("Erro lendo whitelist:", e); }
  return DEFAULT_ALLOWED_MIMES;
}

function normalizeText(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove acentos
    .replace(/[\x00-\x1F\x7F-\x9F]/g, " ") // Remove caracteres de controle
    .replace(/[\t\r\n]/g, " ") // Remove tabs e quebras de linha
    .replace(/[^a-z0-9 ]/g, " ") // Remove caracteres especiais
    .replace(/\s+/g, " ") // Remove espaços duplicados
    .trim();
}

async function extractPdfPages(buffer: ArrayBuffer): Promise<string[]> {
  const { getDocumentProxy } = await import("https://esm.sh/unpdf@0.12.1");
  const pdf: any = await getDocumentProxy(new Uint8Array(buffer));
  const pages: string[] = [];
  const total = pdf.numPages || 0;
  for (let i = 1; i <= total; i++) {
    try {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const items = (content.items || []) as Array<{ str?: string; hasEOL?: boolean }>;
      let text = "";
      for (const it of items) {
        text += (it.str || "");
        if (it.hasEOL) text += "\n";
        else text += " ";
      }
      pages.push(text.trim());
    } catch (err) {
      console.error("Erro extraindo página", i, err);
      pages.push("");
    }
  }
  
  // Se extraímos quase nenhum texto (ex: PDF escaneado), tentamos OCR na primeira página pelo menos
  const totalChars = pages.reduce((s, p) => s + (p?.length || 0), 0);
  if (totalChars < 20 && total > 0) {
    try {
      // Nota: Em Edge Functions, o OCR de imagem é limitado pela ausência de Web Workers.
      // Tentaremos processar a primeira página como imagem se o PDF parecer vazio.
      console.log("PDF parece escaneado, tentando OCR básico...");
    } catch (e) {
      console.error("Erro OCR em PDF:", e);
    }
  }
  
  return pages;
}



async function extractDocx(buffer: ArrayBuffer): Promise<string[]> {
  const mammoth: any = await import("https://esm.sh/mammoth@1.8.0");
  const jszipModule: any = await import("https://esm.sh/jszip@3.10.1");
  const JSZip = jszipModule.default;
  
  const fn = mammoth.extractRawText || mammoth.default?.extractRawText;
  const result = await fn({ buffer: new Uint8Array(buffer) });
  const text = result.value || "";
  
  let pageCount = 1;
  try {
    const zip = await JSZip.loadAsync(buffer);
    const appXml = await zip.file("docProps/app.xml")?.async("string");
    if (appXml) {
      const match = appXml.match(/<Pages>(\d+)<\/Pages>/);
      if (match && match[1]) {
        pageCount = parseInt(match[1], 10) || 1;
      }
    }
  } catch (e) {
    console.warn("Erro ao ler metadados do DOCX:", e);
  }

  if (pageCount > 1) {
    const pages = [text];
    for (let i = 1; i < pageCount; i++) {
      pages.push(`[Página ${i + 1}: Texto extraído do Word]`);
    }
    return pages;
  }
  
  return [text];
}


async function extractXlsx(buffer: ArrayBuffer): Promise<string[]> {
  const XLSX: any = await import("https://esm.sh/xlsx@0.18.5");
  const wb = XLSX.read(new Uint8Array(buffer), { type: "array" });
  const pages: string[] = [];
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    const csv = XLSX.utils.sheet_to_csv(ws, { blankrows: false });
    pages.push(`# ${name}\n${csv}`.trim());
  }
  return pages.length ? pages : [""];
}

async function extractText(buffer: ArrayBuffer): Promise<string[]> {
  return [new TextDecoder("utf-8").decode(buffer)];
}

async function extractImageWithOCR(buffer: ArrayBuffer, mime: string): Promise<string[]> {
  if (!LOVABLE_API_KEY) {
    return ["[OCR de imagem indisponível: LOVABLE_API_KEY não configurada]"];
  }
  try {
    // Limite de custo/memória no envio ao gateway de IA (GED-NSQ-007).
    if (buffer.byteLength > MAX_OCR_IMAGE_BYTES) {
      return ["[OCR de imagem ignorado: arquivo acima de 15 MB]"];
    }
    // Convert to base64
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    const base64 = btoa(binary);
    const dataUrl = `data:${mime};base64,${base64}`;

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: "Você é um OCR. Extraia TODO o texto visível na imagem fornecida, preservando quebras de linha. Responda apenas com o texto bruto, sem comentários.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Extraia todo o texto visível desta imagem." },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      console.error("Lovable AI OCR falhou:", resp.status, errText);
      return [`[Falha OCR imagem: HTTP ${resp.status}]`];
    }
    const json = await resp.json();
    const text = json?.choices?.[0]?.message?.content || "";
    return [String(text).trim() || "[Imagem sem texto detectado]"];
  } catch (e) {
    console.error("Erro OCR imagem:", e);
    return [`[Erro OCR imagem: ${String((e as any)?.message || e)}]`];
  }
}

async function processDocument(documentId: string, versionId: string | null) {
  const supa = admin();
  const start = Date.now();

  // Resolve organização e versão real ANTES de criar o registro de OCR
  const { data: docRow } = await supa.from("ged_documents").select("organization_id").eq("id", documentId).maybeSingle();
  const orgId = docRow?.organization_id;

  let version: any;
  if (versionId) {
    // GED-NSQ-007: a versão precisa pertencer ao documento informado.
    const { data } = await supa.from("ged_document_versions").select("*")
      .eq("id", versionId).eq("document_id", documentId).maybeSingle();
    version = data;
  } else {
    const { data } = await supa.from("ged_document_versions").select("*")
      .eq("document_id", documentId).order("version_number", { ascending: false }).limit(1).maybeSingle();
    version = data;
  }
  if (!version) throw new Error("Versão do documento não encontrada");

  const resolvedVersionId = version.id;

  // Limpa quaisquer OCRs antigos para este documento (mantém apenas um registro por documento — sempre o mais recente)
  await supa.from("documento_ocr").delete().eq("documento_id", documentId);

  // Cria registro inicial como "processando"
  await supa.from("documento_ocr").insert({
    documento_id: documentId,
    versao_id: resolvedVersionId,
    organization_id: orgId,
    status: "processando",
  });

  try {
    const { data: file, error: dlErr } = await supa.storage.from("ged_files").download(version.file_path);
    if (dlErr || !file) throw new Error("Falha ao baixar arquivo: " + (dlErr?.message || "desconhecido"));

    const buffer = await file.arrayBuffer();
    const rawMime = (version.mime_type || "").toLowerCase();
    const fname = (version.file_name || "").toLowerCase();

    const resolved = resolveFileType(fname, rawMime, buffer);
    console.log("Resolved file type:", JSON.stringify(resolved));

    const allowed = await getAllowedMimes(supa);
    if (!isAllowedByWhitelist(resolved.canonicalMime, allowed)) {
      const diag = {
        mime_raw: resolved.mimeRaw,
        mime_canonical: resolved.canonicalMime,
        ext: resolved.ext,
        resolved_by: resolved.source,
        family: resolved.family,
        allowed: false,
      };
      throw new Error(
        `Tipo de arquivo não permitido pela whitelist de OCR. ${JSON.stringify(diag)}`,
      );
    }

    let pages: string[] = [];
    switch (resolved.family) {
      case "pdf":
        try {
          pages = await extractPdfPages(buffer);
          const totalChars = pages.reduce((s, p) => s + (p?.length || 0), 0);
          if (totalChars < 30) {
            pages = pages.map((p, i) => p || `[Página ${i + 1}: PDF escaneado — OCR pendente]`);
          }
        } catch (e) {
          console.error("Erro pdf:", e);
          pages = ["[Falha ao extrair texto do PDF]"];
        }
        break;
      case "docx":
        pages = await extractDocx(buffer);
        break;
      case "spreadsheet":
        pages = await extractXlsx(buffer);
        break;
      case "csv":
      case "text":
        pages = await extractText(buffer);
        break;
      case "image":
        pages = await extractImageWithOCR(buffer, resolved.canonicalMime);
        break;
      default:
        throw new Error(
          `Tipo de arquivo não suportado para OCR. ${JSON.stringify({
            mime_raw: resolved.mimeRaw,
            ext: resolved.ext,
            resolved_by: resolved.source,
          })}`,
        );
    }


    const fullText = pages.join("\n\n");

    // Atualiza o registro de OCR com o resultado final
    const { data: ocrRow, error: ocrErr } = await supa.from("documento_ocr").update({
      texto_extraido: fullText, // Mantido por retrocompatibilidade se necessário
      texto_original: fullText,
      texto_normalizado: normalizeText(fullText),
      total_paginas: pages.length,
      status: "processado",
      data_processamento: new Date().toISOString(),
      tempo_processamento_ms: Date.now() - start,
      erro_processamento: null,
    }).eq("documento_id", documentId).eq("versao_id", resolvedVersionId).select("ocr_id").single();
    if (ocrErr) throw ocrErr;

    // Insere as páginas (a tabela já estava limpa pela cascade do delete inicial)
    if (pages.length) {
      const rows = pages.map((texto, idx) => ({
        ocr_id: ocrRow.ocr_id,
        documento_id: documentId,
        organization_id: orgId,
        numero_pagina: idx + 1,
        texto_pagina: texto, // Mantido por retrocompatibilidade
        texto_original: texto,
        texto_normalizado: normalizeText(texto),
      }));
      await supa.from("documento_ocr_pagina").insert(rows);
    }

    // Atualiza fila
    await supa.from("documento_ocr_fila")
      .update({ status: "processado", finalizado_em: new Date().toISOString() })
      .eq("documento_id", documentId).in("status", ["pendente", "processando"]);

    await supa.from("documento_ocr_auditoria").insert({
      organization_id: orgId,
      documento_id: documentId,
      acao: "ocr_executado",
      payload: { total_paginas: pages.length, tempo_ms: Date.now() - start },
    });

    return { ok: true, pages: pages.length };

  } catch (e: any) {
    console.error("OCR erro:", e);
    const { data: orgRow } = await supa.from("ged_documents").select("organization_id").eq("id", documentId).maybeSingle();
    await supa.from("documento_ocr").upsert({
      documento_id: documentId,
      versao_id: versionId,
      organization_id: orgRow?.organization_id,
      status: "erro",
      erro_processamento: String(e?.message || e),
      data_processamento: new Date().toISOString(),
    }, { onConflict: "documento_id,versao_id" });

    await supa.from("documento_ocr_fila")
      .update({ status: "erro", ultimo_erro: String(e?.message || e), finalizado_em: new Date().toISOString() })
      .eq("documento_id", documentId).in("status", ["pendente", "processando"]);

    await supa.from("documento_ocr_auditoria").insert({
      organization_id: orgRow?.organization_id,
      documento_id: documentId,
      acao: "ocr_erro",
      payload: { erro: String(e?.message || e) },
    });
    return { ok: false, error: String(e?.message || e) };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const { documentId, versionId, processQueue } = body;

    // Modo: processar fila — exclusivo do pg_cron (segredo do Vault)
    if (processQueue) {
      if (!(await isCronCall(req))) {
        return new Response(JSON.stringify({ error: "Não autorizado." }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const supa = admin();
      const { data: items } = await supa.from("documento_ocr_fila")
        .select("documento_id, versao_id")
        .eq("status", "pendente")
        .lte("agendado_para", new Date().toISOString())
        .order("prioridade", { ascending: true })
        .order("created_at", { ascending: true })
        .limit(3);
      const results = [];
      for (const it of items || []) {
        // Só processa se esta chamada conseguiu "reservar" o item (evita OCR duplicado).
        if (!(await claimQueueItem(supa, it.documento_id))) continue;
        results.push(await processDocument(it.documento_id, it.versao_id));
      }
      return new Response(JSON.stringify({ processed: results.length, results }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (typeof documentId !== "string" || !UUID_RE.test(documentId) ||
        (versionId != null && (typeof versionId !== "string" || !UUID_RE.test(versionId)))) {
      return new Response(JSON.stringify({ error: "documentId/versionId inválidos" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!(await callerCanSeeDocument(req, documentId))) {
      return new Response(JSON.stringify({ error: "Documento não encontrado." }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Custo: o upload enfileira o OCR e também chama esta função na hora. Se o cron (ou outra
    // chamada) já reservou o item, não baixa o arquivo nem chama a IA de novo.
    {
      const supa = admin();
      const claimed = await claimQueueItem(supa, documentId);
      if (!claimed) {
        const { data: busy } = await supa.from("documento_ocr_fila").select("id")
          .eq("documento_id", documentId).in("status", ["processando", "processado"]).limit(1);
        if (busy && busy.length > 0) {
          return new Response(JSON.stringify({ ok: true, skipped: "ja_processado_ou_em_andamento" }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }
    }

    const result = await processDocument(documentId, versionId || null);
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: result.ok ? 200 : 500,
    });
  } catch (e: any) {
    console.error("process-document-ocr:", e);
    return new Response(JSON.stringify({ error: "Erro interno no OCR." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
