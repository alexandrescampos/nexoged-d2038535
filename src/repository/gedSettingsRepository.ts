import { supabase } from "@/integrations/supabase/client";
import { DocumentType, CustomField } from "@/types/ged";
import { visibleDocumentTypeFields } from "@/utils/document-type-fields";

export const gedSettingsRepository = {
  async getDocumentTypes(organizationId: string) {
    const { data, error } = await supabase
      .from("ged_document_types")
      .select("*, associated_fields:ged_document_type_custom_fields(custom_field:custom_fields(*))")
      .eq("organization_id", organizationId)
      .order("name", { ascending: true });

    if (error) throw error;
    
    return (data || []).map((type: any) => ({
      ...type,
      associated_fields: visibleDocumentTypeFields<CustomField>(type.associated_fields)
    })) as DocumentType[];
  },

  async getCustomFields(organizationId: string) {
    const { data, error } = await supabase
      .from("custom_fields")
      .select("*")
      .eq("organization_id", organizationId)
      .order("name", { ascending: true });

    if (error) throw error;
    return data as CustomField[];
  },

  async createDocumentType(type: any, customFieldIds?: string[]) {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("ged_document_types")
      .insert([{
        name: type.name,
        initials: type.initials,
        organization_id: type.organization_id,
        description: type.description,
        requires_expiration_date: type.requires_expiration_date,
        requires_creation_date: type.requires_creation_date,
        politica_assinatura_id: type.politica_assinatura_id ?? null,
        fluxo_aprovacao_id: type.fluxo_aprovacao_id ?? null,
        nivel_sigilo_padrao: type.nivel_sigilo_padrao ?? "INTERNO",
        ocr_obrigatorio: !!type.ocr_obrigatorio,
        pdfa_obrigatorio: !!type.pdfa_obrigatorio,
        dias_retencao: type.dias_retencao ?? null,
        created_by: user?.id
      }])
      .select()
      .single();

    if (error) throw error;

    if (customFieldIds && customFieldIds.length > 0) {
      const links = customFieldIds.map(cfId => ({
        document_type_id: data.id,
        custom_field_id: cfId
      }));
      const { error: linkError } = await supabase
        .from("ged_document_type_custom_fields")
        .insert(links);
      if (linkError) throw linkError;
    }

    return data as DocumentType;
  },

  async updateDocumentType(id: string, updates: any, customFieldIds?: string[]) {
    const { data, error } = await supabase
      .from("ged_document_types")
      .update({
        name: updates.name,
        initials: updates.initials,
        description: updates.description,
        requires_expiration_date: updates.requires_expiration_date,
        requires_creation_date: updates.requires_creation_date,
        politica_assinatura_id: updates.politica_assinatura_id ?? null,
        fluxo_aprovacao_id: updates.fluxo_aprovacao_id ?? null,
        nivel_sigilo_padrao: updates.nivel_sigilo_padrao ?? "INTERNO",
        ocr_obrigatorio: !!updates.ocr_obrigatorio,
        pdfa_obrigatorio: !!updates.pdfa_obrigatorio,
        dias_retencao: updates.dias_retencao ?? null,
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    if (customFieldIds !== undefined) {
      // Refresh links: delete existing and insert new
      await supabase
        .from("ged_document_type_custom_fields")
        .delete()
        .eq("document_type_id", id);

      if (customFieldIds.length > 0) {
        const links = customFieldIds.map(cfId => ({
          document_type_id: id,
          custom_field_id: cfId
        }));
        const { error: linkError } = await supabase
          .from("ged_document_type_custom_fields")
          .insert(links);
        if (linkError) throw linkError;
      }
    }

    return data as DocumentType;
  },

  async deleteDocumentType(id: string) {
    const { error } = await supabase
      .from("ged_document_types")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return true;
  }
};
