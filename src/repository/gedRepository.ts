import { supabase } from "@/integrations/supabase/client";
import { Document, Folder, Sector } from "@/types/ged";
import { visibleDocumentTypeFields } from "@/utils/document-type-fields";
import { getCachedSignedUrl, IMMUTABLE_CACHE_CONTROL } from "@/lib/storageCache";

export const gedRepository = {
  // Documentos
  async getDocuments(params: {
    organizationId: string;
    folderId?: string | null;
    isFavorite?: boolean;
    status?: string;
    searchTerm?: string;
    tags?: string[];
    page?: number;
    pageSize?: number;
    userId?: string;
  }) {
    // Pre-fetch favorite doc ids for this user (used both for is_favorite flag and filtering)
    let favoriteIds: string[] = [];
    if (params.userId) {
      const { data: favs } = await supabase
        .from("ged_user_favorites")
        .select("document_id")
        .eq("user_id", params.userId);
      
      favoriteIds = (favs || []).map((f: any) => f.document_id);
    }

    let query = supabase
      .from("ged_documents")
      .select(`
        *,
        versions:ged_document_versions(mime_type, version_number, file_name, file_size, created_by),
        document_type_data:ged_document_types(*, associated_fields:ged_document_type_custom_fields(custom_field:custom_fields(*))),
        custom_field_values:ged_document_custom_field_values(*, field_data:custom_fields(*)),
        signatures:documento_assinatura(id, assinante_id, tipo_assinatura, status, assinado_em, hash_evidencia, certificado_info)
      `, { count: "exact" });
    
    if (params.organizationId) {
      query = query.eq("organization_id", params.organizationId);
    }

    // When searching or filtering favorites, look across the whole organization (ignore current folder)
    if (params.folderId !== undefined && !params.searchTerm && !params.isFavorite) {
      if (params.folderId === null) {
        query = query.is("past_id", null);
      } else {
        query = query.eq("past_id", params.folderId);
      }
    }

    const queryParamsSnapshot = {
      organizationId: params.organizationId,
      folderId: params.folderId,
      isFavorite: params.isFavorite,
      searchTerm: params.searchTerm,
      tags: params.tags,
      page: params.page,
      userId: params.userId,
    };

    if (params.isFavorite) {
      if (favoriteIds.length === 0) {
        return {
          data: [],
          count: 0,
          debug: {
            favoriteIds,
            queryParams: queryParamsSnapshot,
            returnedIds: [],
            count: 0,
            note: "No favorites found for this user",
          },
        };
      }
      query = query.in("id", favoriteIds);
    }

    const today = new Date().toISOString().split('T')[0];
    const next30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    if (params.status === 'expired') {
      query = query.lt("expiration_date", today).neq("status", "deleted");
    } else if (params.status === 'near_expiry') {
      query = query.gte("expiration_date", today).lte("expiration_date", next30Days).neq("status", "deleted");
    } else if (params.status) {
      query = query.eq("status", params.status);
    } else {
      query = query.neq("status", "deleted");
    }

    if (params.searchTerm) {
      // Sanitize term to avoid breaking the PostgREST `or` syntax
      const term = params.searchTerm.replace(/[,(){}"]/g, " ").trim();
      if (term) {
        // PostgREST can't do partial ilike on array columns, so we pre-resolve
        // which document ids have any tag/keyword that partially matches the term.
        const lowerTerm = term.toLowerCase();
        const { data: allTagRows } = await supabase
          .from("ged_documents")
          .select("id, tags, keywords")
          .eq("organization_id", params.organizationId)
          .neq("status", "deleted")
          .limit(5000);
        const matchedIds: string[] = [];
        (allTagRows || []).forEach((row: any) => {
          const tags: string[] = Array.isArray(row.tags) ? row.tags : [];
          const kws: string[] = Array.isArray(row.keywords) ? row.keywords : [];
          if (
            tags.some(t => typeof t === "string" && t.toLowerCase().includes(lowerTerm)) ||
            kws.some(k => typeof k === "string" && k.toLowerCase().includes(lowerTerm))
          ) {
            matchedIds.push(row.id);
          }
        });

        const idsClause = matchedIds.length > 0
          ? `,id.in.(${matchedIds.join(",")})`
          : "";

        query = query.or(
          `title.ilike.%${term}%,description.ilike.%${term}%${idsClause}`
        );
      }
    }

    if (params.tags && params.tags.length > 0) {
      // Documents whose tags array overlaps any of the selected tags
      const sanitized = params.tags
        .map(t => t.replace(/[,(){}"]/g, " ").trim())
        .filter(Boolean);
      if (sanitized.length > 0) {
        query = query.overlaps("tags", sanitized);
      }
    }

    const from = (params.page || 0) * (params.pageSize || 20);
    const to = from + (params.pageSize || 20) - 1;

    const { data, error, count } = await query
      .order("updated_at", { ascending: false })
      .range(from, to);

    if (error) throw error;
    const favoriteSet = new Set(favoriteIds);
    const formattedData = (data || []).map(doc => {
      const versions = (doc as any).versions || [];
      const latestVersion = [...versions].sort((a, b) => (b.version_number || 0) - (a.version_number || 0))[0];
      const allSignatures = (doc as any).signatures || [];
      // Somente assinaturas efetivamente concluídas contam como "Assinado".
      // Registros PENDENTE são criados automaticamente pela política/fluxo no upload.
      const signatures = allSignatures.filter(
        (s: any) => s?.status === "ASSINADA" && !!s?.assinado_em
      );
      const pendingSignaturesCount = allSignatures.length - signatures.length;

      return {
        ...doc,
        is_favorite: favoriteSet.has(doc.id),
        has_file: versions.length > 0,
        file_name: latestVersion?.file_name,
        file_size: latestVersion?.file_size,
        mime_type: latestVersion?.mime_type || 'application/octet-stream',
        custom_field_values: doc.custom_field_values || [],
        signatures,
        pending_signatures_count: pendingSignaturesCount,
        has_signatures: signatures.length > 0,
        document_type_data: doc.document_type_data ? {
          ...doc.document_type_data,
          associated_fields: visibleDocumentTypeFields(doc.document_type_data.associated_fields)
        } : null
      };
    });

    // Resolve signer names
    const signerIds = Array.from(new Set(
      formattedData.flatMap((d: any) => (d.signatures || []).map((s: any) => s.assinante_id).filter(Boolean))
    ));
    if (signerIds.length > 0) {
      const { data: signers } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", signerIds);
      const signerMap = new Map((signers || []).map((s: any) => [s.id, s]));
      formattedData.forEach((d: any) => {
        d.signatures = (d.signatures || []).map((s: any) => ({
          ...s,
          signer_name: signerMap.get(s.assinante_id)?.full_name || null,
          signer_email: signerMap.get(s.assinante_id)?.email || null,
        }));
      });
    }

    // Fetch uploader names
    const creatorIds = Array.from(new Set(formattedData.map((d: any) => d.created_by).filter(Boolean)));
    if (creatorIds.length > 0) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", creatorIds);
      const nameMap = new Map((profs || []).map((p: any) => [p.id, p.full_name]));
      formattedData.forEach((d: any) => { d.creator_name = nameMap.get(d.created_by) || null; });
    }

    return {
      data: formattedData as unknown as Document[],
      count,
      debug: {
        favoriteIds,
        queryParams: queryParamsSnapshot,
        returnedIds: formattedData.map((d: any) => d.id),
        count,
      },
    };
  },

  async getRecentDocuments(params: {
    organizationId: string;
    userId: string;
    limit?: number;
  }) {
    const { data: recentActions, error: logError } = await supabase
      .from("ged_audit_log")
      .select("document_id, created_at")
      .eq("organization_id", params.organizationId)
      .eq("user_id", params.userId)
      .not("document_id", "is", null)
      .in("action", ["viewed", "downloaded", "uploaded", "created"])
      .order("created_at", { ascending: false })
      .limit(params.limit || 50);

    if (logError) throw logError;

    if (!recentActions || recentActions.length === 0) {
      return { data: [], count: 0 };
    }

    const documentIds = Array.from(new Set(recentActions.map(a => a.document_id)));
    
    const { data: docs, error: docError } = await supabase
      .from("ged_documents")
      .select(`
        *,
        versions:ged_document_versions(mime_type, version_number, file_name)
      `)
      .in("id", documentIds)
      .neq("status", "deleted");

    if (docError) throw docError;

    const sortedDocs = documentIds
      .map(id => docs.find(d => d.id === id))
      .filter(Boolean) as any[];

    const formattedData = sortedDocs.map(doc => {
      const versions = doc.versions || [];
      const latestVersion = [...versions].sort((a, b) => (b.version_number || 0) - (a.version_number || 0))[0];

      return {
        ...doc,
        has_file: versions.length > 0,
        file_name: latestVersion?.file_name,
        mime_type: latestVersion?.mime_type || 'application/octet-stream'
      };
    });

    return { data: formattedData as unknown as Document[], count: formattedData.length };
  },

  async createDocument(doc: any, file?: File, onProgress?: (p: number) => void, customFields?: Record<string, any>) {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { data: document, error: docError } = await supabase
      .from("ged_documents")
      .insert([{
        ...doc,
        created_by: user?.id,
        owner_id: doc.owner_id || user?.id,
        sigilo: doc.sigilo || 'PUBLICO',
        page_count: doc.page_count || 1
      }])
      .select()
      .single();

    if (docError) throw docError;

    if (customFields && document) {
      const values = Object.entries(customFields).map(([fieldId, value]) => ({
        document_id: document.id,
        custom_field_id: fieldId,
        value: value?.toString()
      }));
      
      if (values.length > 0) {
        const { error: valuesError } = await supabase
          .from("ged_document_custom_field_values")
          .insert(values);
        if (valuesError) console.error("Erro ao salvar campos customizados:", valuesError);
      }
    }

    if (file && document) {
      try {
        await this.uploadVersion(document.id, 1, file, onProgress);
      } catch (error) {
        await supabase
          .from("ged_documents")
          .update({ status: 'deleted', updated_at: new Date().toISOString() })
          .eq("id", document.id);
        throw error;
      }
    }

    // Aplica política do tipo de documento (gera etapas de aprovação e assinantes)
    if (document?.document_type_id) {
      const { error: policyError } = await supabase.rpc("apply_document_type_policy", { p_document_id: document.id });
      if (policyError) {
        console.error("Falha ao aplicar política do tipo de documento:", policyError);
      }
    }

    return document;
  },

  async updateDocument(id: string, updates: any, customFields?: Record<string, any>) {
    const { data, error } = await supabase
      .from("ged_documents")
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    if (customFields) {
      // Refresh values
      await supabase
        .from("ged_document_custom_field_values")
        .delete()
        .eq("document_id", id);

      const values = Object.entries(customFields).map(([fieldId, value]) => ({
        document_id: id,
        custom_field_id: fieldId,
        value: value?.toString()
      }));
      
      if (values.length > 0) {
        const { error: valuesError } = await supabase
          .from("ged_document_custom_field_values")
          .insert(values);
        if (valuesError) console.error("Erro ao atualizar campos customizados:", valuesError);
      }
    }
    return data;
  },

  async uploadVersion(documentId: string, versionNumber: number, file: File, onProgress?: (p: number) => void) {
    const sanitizedName = file.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `documents/${documentId}/v${versionNumber}_${sanitizedName}`;
    
    const { error: uploadError } = await supabase.storage
      .from("ged_files")
      .upload(filePath, file, {
        cacheControl: IMMUTABLE_CACHE_CONTROL,
        contentType: file.type || undefined,
      });

    if (uploadError) throw uploadError;

    const { data: version, error: versionError } = await supabase
      .from("ged_document_versions")
      .insert([{
        document_id: documentId,
        version_number: versionNumber,
        version_major: versionNumber,
        version_minor: 0,
        version_label: `${versionNumber}.0`,
        change_description: versionNumber === 1 ? "Versão inicial" : `Versão ${versionNumber}`,
        status: "APROVADA",
        file_path: filePath,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type,
        created_by: (await supabase.auth.getSession()).data.session?.user.id
      }])
      .select()
      .single();

    if (versionError) throw versionError;

    await supabase.from("ged_documents").update({
      current_version_id: version.id,
      latest_version_number: `${versionNumber}.0`,
      latest_version_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq("id", documentId);

    // A compressão de imagens já é feita no navegador antes do upload (documentProcessor);
    // a antiga chamada à edge function process-document (baixar + recomprimir + regravar) foi removida.

    // Enfileira OCR e dispara o processamento assíncrono
    try {
      await supabase.rpc('enqueue_document_ocr', {
        p_documento_id: documentId,
        p_versao_id: version.id,
        p_prioridade: 5,
      });
      supabase.functions.invoke('process-document-ocr', {
        body: { documentId, versionId: version.id }
      }).catch(err => console.error("Erro no OCR:", err));
    } catch (e) {
      console.error("Erro ao enfileirar OCR:", e);
    }

    return version;
  },

  // Hierarquia
  async getSectors(departmentId: string): Promise<Sector[]> {
    const { data, error } = await supabase
      .from("sectors")
      .select("*")
      .eq("dept_id", departmentId)
      .eq("set_in_ativo", true);
    if (error) throw error;
    return data as unknown as Sector[];
  },

  async getFolders(organizationId: string, parentId: string | null = null, sectorId: string | null = null): Promise<Folder[]> {
    let query = supabase
      .from("folders")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("past_in_ativa", true);

    if (parentId) {
      query = query.eq("past_id_pai", parentId);
    } else {
      query = query.is("past_id_pai", null);
    }

    if (sectorId) {
      query = query.eq("set_id", sectorId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as unknown as Folder[];
  },

  async getAllFolders(organizationId: string): Promise<Folder[]> {
    const { data, error } = await supabase
      .from("folders")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("past_in_ativa", true);
    if (error) throw error;
    return data as unknown as Folder[];
  },


  // Auditoria
  async logAction(organizationId: string, action: string, documentId?: string, details?: any) {
    const { error } = await supabase.from("ged_audit_log").insert([{
      organization_id: organizationId,
      user_id: (await supabase.auth.getUser()).data.user?.id,
      document_id: documentId,
      action,
      details: details || {},
    }]);
    if (error) console.error("Erro ao registrar log:", error);
  },
  
  async toggleFavorite(documentId: string, isFavorite: boolean) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Usuário não autenticado");

    if (isFavorite) {
      const { error } = await supabase
        .from("ged_user_favorites")
        .upsert([{ user_id: user.id, document_id: documentId }], { onConflict: "user_id,document_id" });
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("ged_user_favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("document_id", documentId);
      if (error) throw error;
    }
    return true;
  },

  async deleteDocument(documentId: string) {
    const nowIso = new Date().toISOString();
    const { error } = await supabase
      .from("ged_documents")
      .update({ status: 'deleted', deleted_at: nowIso, updated_at: nowIso })
      .eq("id", documentId);

    if (error) throw error;
    return true;
  },

  async getDownloadUrl(documentId: string) {
    // getSession lê a sessão local (sem ida ao servidor de autenticação, como fazia o getUser).
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    const { data: doc } = await supabase.from("ged_documents").select("organization_id").eq("id", documentId).single();
    if (user && doc) {
      await this.logAction(doc.organization_id, "viewed", documentId);
    }

    const { data: version, error: versionError } = await supabase
      .from("ged_document_versions")
      .select("file_path, file_name")
      .eq("document_id", documentId)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (versionError) throw versionError;
    if (!version?.file_path) {
      throw new Error("Este documento não possui arquivo anexado.");
    }

    // Mesmo link enquanto válido: reabrir o documento usa o cache do navegador.
    const url = await getCachedSignedUrl(version.file_path);
    return { url, fileName: version.file_name };
  }
};