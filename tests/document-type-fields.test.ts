import { describe, expect, it } from "bun:test";
import { visibleDocumentTypeFields } from "../src/utils/document-type-fields";

describe("campos associados ao tipo de documento", () => {
  it("preserva os campos visíveis e remove relações ocultas sem impedir a leitura do tipo", () => {
    const field = { id: "campo-paula", name: "Cliente" };
    expect(visibleDocumentTypeFields([{ custom_field: null }, { custom_field: field }])).toEqual([field]);
  });
  it("retorna uma lista vazia quando não existem associações", () => {
    expect(visibleDocumentTypeFields(null)).toEqual([]);
  });
});