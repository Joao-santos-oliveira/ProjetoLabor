import { describe, expect, it } from "vitest";
import { Workbook } from "exceljs";
import { criarArquivoFinanceiro } from "@/lib/exportar-planilha-financeira";
import type { LancamentoComRelacoes } from "@/types/database";
import type { DreLinha } from "@/lib/financeiro";

function movimento(overrides: Partial<LancamentoComRelacoes> = {}): LancamentoComRelacoes {
  return {
    id: "l1", empresa_id: "e1", categoria_id: "c1", conta_bancaria_id: null,
    tipo: "receita", data_lancamento: "2026-12-18", competencia: "2026-12",
    descricao: "Venda", favorecido: "Cliente", valor_centavos: 12345,
    forma_pagamento: "pix", status: "pago", parcela: null, observacao: "Origem",
    categoria_nome: "Vendas", grupo_dre: "receita_bruta", conta_bancaria_nome: null,
    criado_em: "", atualizado_em: "", arquivado_em: null, ...overrides,
  };
}
async function abrir(lancamentos: LancamentoComRelacoes[], dre?: DreLinha[], regime: "competencia" | "caixa" = "competencia") {
  const buffer = await criarArquivoFinanceiro({ empresa: "Empresa", competencia: "2026-12", lancamentos, dre, regime });
  const livro = new Workbook();
  await livro.xlsx.load(buffer);
  return livro;
}
describe("Excel financeiro", () => {
  it("vincula entradas, saídas, resumo e DRE com valores em cache", async () => {
    const livro = await abrir([movimento(), movimento({
      id: "l2", tipo: "despesa", grupo_dre: "despesa_operacional", categoria_nome: "Aluguel",
      valor_centavos: 4000, status: "pendente",
    })]);
    const receitas = livro.getWorksheet("RECEITAS")!;
    const despesas = livro.getWorksheet("DESPESAS")!;
    expect(receitas.getCell("I6").value).toBe(123.45);
    expect(receitas.getCell("B6").value).toBe("2026-12");
    expect(receitas.getCell("A6").numFmt).toBe("dd/mm/yyyy");
    expect(despesas.getCell("H6").value).toBe("Pendente");
    expect(livro.getWorksheet("ENT X SAI")?.getCell("C8").value).toEqual({ formula: "C6-C7", result: 83.45 });
    expect(livro.getWorksheet("ENT X SAI")?.getCell("C10").value).toMatchObject({ result: 40 });
    expect(livro.getWorksheet("DRE")?.getCell("C20").value).toEqual({ formula: "C18+C19", result: 83.45 });
    expect(livro.getWorksheet("DRE")?.getCell("C12").value).toMatchObject({ result: -40 });
    expect(livro.getWorksheet("Financeiro")?.getCell("C9").value).toEqual({ formula: "DRE!C20", result: 83.45 });
    expect(receitas.getImages()).toHaveLength(1);
  });
  it("preserva ajustes estimados e usa somente liquidados no regime de caixa", async () => {
    const linha: DreLinha = { codigo: "03", titulo: "Deduções", tipo: "deducao",
      valoresPorMes: { "2026-12": -250 }, acumuladoCentavos: -250, margemSobRobPct: null };
    const livro = await abrir([movimento({ status: "pendente" })], [linha], "caixa");
    const dre = livro.getWorksheet("DRE")!;
    expect(dre.getCell("D8").value).toBe(-2.5);
    expect(dre.getCell("C6").result).toBe(0);
    expect(dre.getCell("C8").value).toMatchObject({ result: -2.5 });
    expect((dre.getCell("C6").value as { formula: string }).formula).toContain('"Liquidado"');
  });
  it("exporta um mês vazio com fórmulas válidas", async () => {
    const livro = await abrir([]);
    expect(livro.getWorksheet("RECEITAS")?.getCell("I3").result).toBe(0);
    expect(livro.getWorksheet("DRE")?.getCell("C20").value).toMatchObject({ formula: "C18+C19" });
    expect(livro.getWorksheet("DRE")?.getCell("C20").result).toBe(0);
  });
});
