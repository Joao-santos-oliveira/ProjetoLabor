import { describe, expect, it } from "vitest";
import { DOCUMENTO_A_INFORMAR } from "@/lib/documents";
import { empresaSchema } from "@/lib/validators/empresas";

describe("documento da empresa", () => {
  it("aceita o documento pendente no formulário e ao salvar", () => {
    const empresa = { nome: "Empresa exemplo", proprietario: "A informar", documento: "", endereco: "", status: "ativa" as const };
    const resultado = empresaSchema.parse(empresa);
    expect(resultado.documento).toBe(DOCUMENTO_A_INFORMAR);
    expect(empresaSchema.safeParse(resultado).success).toBe(true);
  });

  it("rejeita documentos preenchidos inválidos", () => {
    expect(empresaSchema.safeParse({ nome: "Empresa exemplo", proprietario: "A informar", documento: "123", endereco: "" }).success).toBe(false);
  });
});
