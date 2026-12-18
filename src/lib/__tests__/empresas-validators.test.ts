import { describe, expect, it } from "vitest";
import { contratoSchema, empresaSchema } from "@/lib/validators/empresas";

describe("validadores Zod de Empresas e Contratos", () => {
  it("valida empresa com CNPJ válido e limpa máscara", () => {
    const res = empresaSchema.safeParse({
      nome: "Construtora Alvorada",
      proprietario: "Carlos Mendes",
      documento: "11.222.333/0001-81",
      endereco: "Av. Paulista, 1000",
      status: "ativa",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.documento).toBe("11222333000181");
    }
  });

  it("rejeita empresa com CPF/CNPJ inválido", () => {
    const res = empresaSchema.safeParse({
      nome: "Empresa X",
      proprietario: "Fulano",
      documento: "111.111.111-11",
    });

    expect(res.success).toBe(false);
  });

  it("valida contrato e impede data final anterior à inicial", () => {
    expect(
      contratoSchema.safeParse({
        empresa_id: "emp-1",
        data_inicio: "2026-01-01",
        data_fim: "2026-12-31",
        valor: "4.500,00",
        status: "ativo",
      }).success
    ).toBe(true);

    expect(
      contratoSchema.safeParse({
        empresa_id: "emp-1",
        data_inicio: "2026-12-31",
        data_fim: "2026-01-01",
        valor: "4.500,00",
        status: "ativo",
      }).success
    ).toBe(false);
  });
});

