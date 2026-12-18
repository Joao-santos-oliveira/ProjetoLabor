import { describe, expect, it } from "vitest";
import { Workbook } from "exceljs";
import { criarArquivoFinanceiro } from "@/lib/exportar-planilha-financeira";
import type { LancamentoComRelacoes } from "@/types/database";

describe("Excel financeiro", () => {
  it("gera uma pasta com cabeçalhos, valores numéricos e fórmulas", async () => {
    const lancamento: LancamentoComRelacoes = {
      id: "l1", empresa_id: "e1", categoria_id: "c1", conta_bancaria_id: null,
      tipo: "receita", data_lancamento: "2026-12-18", competencia: "2026-12",
      descricao: "Venda", favorecido: "Cliente", valor_centavos: 12345,
      forma_pagamento: "pix", status: "pago", parcela: null, observacao: null,
      categoria_nome: "Vendas", grupo_dre: "receita_bruta", conta_bancaria_nome: null,
      criado_em: "", atualizado_em: "", arquivado_em: null,
    };
    const buffer = await criarArquivoFinanceiro({ empresa: "Empresa", competencia: "2026-12", lancamentos: [lancamento] });
    const livro = new Workbook();
    await livro.xlsx.load(buffer);
    const folha = livro.getWorksheet("Financeiro");
    expect(folha?.getCell("B1").value).toBe("Empresa");
    expect(folha?.getCell("H5").value).toBe(123.45);
    expect(folha?.getCell("H6").value).toEqual({ formula: 'SUMIF(B5:B5,"Receita",H5:H5)' });
    expect(folha?.getCell("A4").fill.type).toBe("pattern");
  });

  it("exporta um mês vazio sem fórmulas circulares", async () => {
    const buffer = await criarArquivoFinanceiro({ empresa: "Empresa", competencia: "2027-01", lancamentos: [] });
    const livro = new Workbook();
    await livro.xlsx.load(buffer);
    expect(livro.getWorksheet("Financeiro")?.getCell("H5").value).toEqual({ formula: "0" });
  });
});
