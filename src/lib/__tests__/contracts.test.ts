import { describe, expect, it } from "vitest";
import {
  classificarAlertaContrato,
  dataVigenciaValida,
  diasParaVencimento,
  formatarDataBR,
  gerarCsvEmpresas,
  progressoVigencia,
  resumirRecebimentosContrato,
} from "@/lib/contracts";

describe("contract helpers (Fase 2)", () => {
  const ref = new Date(2026, 11, 10); // 10/12/2026

  it("calcula dias para vencimento corretamente", () => {
    expect(diasParaVencimento("2026-12-20", ref)).toBe(10);
    expect(diasParaVencimento("2026-12-10", ref)).toBe(0);
    expect(diasParaVencimento("2026-12-05", ref)).toBe(-5);
  });

  it("classifica alertas de vencimento conforme status e prazo", () => {
    expect(classificarAlertaContrato("ativo", "2026-12-05", ref)).toBe("vencido");
    expect(classificarAlertaContrato("ativo", "2026-12-20", ref)).toBe("critico");
    expect(classificarAlertaContrato("ativo", "2027-01-05", ref)).toBe("atencao");
    expect(classificarAlertaContrato("ativo", "2027-06-01", ref)).toBe("regular");
    expect(classificarAlertaContrato("encerrado", "2026-12-05", ref)).toBe("encerrado");
  });

  it("calcula progresso de vigência entre 0 e 100", () => {
    expect(progressoVigencia("2026-12-01", "2026-12-21", ref)).toBe(45);
    expect(progressoVigencia("2027-01-01", "2027-12-31", ref)).toBe(0);
    expect(progressoVigencia("2025-01-01", "2025-12-31", ref)).toBe(100);
  });

  it("formata datas ISO para DD/MM/AAAA e gera CSV com BOM UTF-8", () => {
    expect(formatarDataBR("2026-12-10")).toBe("10/12/2026");

    const csv = gerarCsvEmpresas([
      {
        id: "1",
        nome: "Empresa Teste",
        proprietario: "João",
        endereco: "Rua A, 10",
        documento: "11222333000181",
        tipo_consultoria_id: null,
        tipo_consultoria_nome: "Gestão",
        status: "ativa",
        contratos_ativos: 2,
        proximo_vencimento: null,
        criado_em: "",
        atualizado_em: "",
        arquivado_em: null,
      },
    ]);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("11.222.333/0001-81");
    expect(csv).toContain("Empresa Teste");
  });
});



it("soma apenas receitas vinculadas e não arquivadas ao contrato", () => {
  const base = { contrato_id: "c1", tipo: "receita", status: "pago", arquivado_em: null, valor_centavos: 100 };
  expect(resumirRecebimentosContrato("c1", [
    base, { ...base, status: "pendente", valor_centavos: 250 },
    { ...base, contrato_id: "c2" }, { ...base, tipo: "despesa" },
    { ...base, arquivado_em: "2026-12-01" },
  ])).toEqual({ recebido: 100, aReceber: 250 });
});


it("valida a data final da vigência", () => {
  expect(dataVigenciaValida("2027-12-31", "2026-01-01")).toBe(true);
  expect(dataVigenciaValida("2026-01-01", "2026-01-01")).toBe(true);
  expect(dataVigenciaValida("2025-12-31", "2026-01-01")).toBe(false);
  expect(dataVigenciaValida("2027-02-30", "2026-01-01")).toBe(false);
});
