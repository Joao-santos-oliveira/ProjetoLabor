import { describe, expect, it } from "vitest";
import {
  calcularDre,
  calcularEntradasSaidas,
  parseImportacaoPlanilha,
} from "@/lib/financeiro";
import { MOCK_CATEGORIAS } from "@/lib/data/financeiro-mock";
import type { ContaBancaria, Lancamento, Notinha } from "@/types/database";

const TS = {
  criado_em: "2026-12-01T10:00:00Z",
  atualizado_em: "2026-12-01T10:00:00Z",
  arquivado_em: null,
};

describe("Motor Financeiro e DRE de 15 linhas", () => {
  const lancamentos: Lancamento[] = [
    {
      id: "l1",
      empresa_id: "emp-1",
      categoria_id: "cat-rec-vendas",
      conta_bancaria_id: "c1",
      tipo: "receita",
      data_lancamento: "2026-12-05",
      competencia: "2026-12",
      descricao: "Vendas PIX",
      favorecido: "Clientes",
      valor_centavos: 1000000, // R$ 10.000,00
      forma_pagamento: "pix",
      status: "pago",
      parcela: null,
      observacao: null,
      ...TS,
    },
    {
      id: "l2",
      empresa_id: "emp-1",
      categoria_id: "cat-imp-simples",
      conta_bancaria_id: "c1",
      tipo: "despesa",
      data_lancamento: "2026-12-20",
      competencia: "2026-12",
      descricao: "Simples Nacional",
      favorecido: "Receita Federal",
      valor_centavos: 60000, // R$ 600,00
      forma_pagamento: "boleto",
      status: "pendente",
      parcela: null,
      observacao: null,
      ...TS,
    },
    {
      id: "l3",
      empresa_id: "emp-1",
      categoria_id: "cat-cus-cmv",
      conta_bancaria_id: "c1",
      tipo: "despesa",
      data_lancamento: "2026-12-10",
      competencia: "2026-12",
      descricao: "Mercadorias",
      favorecido: "Casa Dantas",
      valor_centavos: 340000, // R$ 3.400,00
      forma_pagamento: "boleto",
      status: "pago",
      parcela: null,
      observacao: null,
      ...TS,
    },
    {
      id: "l4",
      empresa_id: "emp-1",
      categoria_id: "cat-desp-labor",
      conta_bancaria_id: "c1",
      tipo: "despesa",
      data_lancamento: "2026-12-15",
      competencia: "2026-12",
      descricao: "Honorários Labor",
      favorecido: "Hilton José de Oliveira",
      valor_centavos: 150000, // R$ 1.500,00
      forma_pagamento: "pix",
      status: "pago",
      parcela: null,
      observacao: null,
      ...TS,
    },
  ];

  it("calcula ROB, ROL, Margem de Contribuição, EBITDA e Lucro Líquido em Regime de Competência", () => {
    const dre = calcularDre({
      lancamentos,
      categorias: MOCK_CATEGORIAS,
      meses: ["2026-12"],
      regime: "competencia",
    });

    expect(dre.linhas).toHaveLength(15);
    expect(dre.resumoAcumulado.receitaBrutaCentavos).toBe(1000000);
    expect(dre.resumoAcumulado.receitaLiquidaCentavos).toBe(940000);
    expect(dre.resumoAcumulado.margemContribuicaoCentavos).toBe(600000);
    expect(dre.resumoAcumulado.ebitdaCentavos).toBe(450000);
    expect(dre.resumoAcumulado.lucroLiquidoCentavos).toBe(450000);
    expect(dre.resumoAcumulado.margemLiquidaPct).toBe(45);
  });

  it("ignora lançamentos pendentes quando em Regime de Caixa", () => {
    const dreCaixa = calcularDre({
      lancamentos,
      categorias: MOCK_CATEGORIAS,
      meses: ["2026-12"],
      regime: "caixa",
    });

    // O Simples pendente (60.000) não entra no regime de caixa
    expect(dreCaixa.resumoAcumulado.receitaLiquidaCentavos).toBe(1000000);
    expect(dreCaixa.resumoAcumulado.lucroLiquidoCentavos).toBe(510000);
  });

  it("aplica estimativas opcionais na DRE e preserva lançamentos reais", () => {
    const configuracao = {
      depreciacaoPercentual: 10, cartaoPercentual: 2,
      mostrarNotinhas: true, mostrarHonorarios: false, regime: "competencia" as const,
    };
    const cartao = { ...lancamentos[0], forma_pagamento: "cartao_credito" as const };
    const dre = calcularDre({ lancamentos: [cartao, ...lancamentos.slice(1)],
      categorias: MOCK_CATEGORIAS, meses: ["2026-12"], configuracao });
    expect(dre.linhas.find((l) => l.codigo === "03")?.acumuladoCentavos).toBe(-20000);
    expect(dre.resumoAcumulado.ebitdaCentavos).toBe(430000);
    expect(dre.linhas.find((l) => l.codigo === "09")?.acumuladoCentavos).toBe(-43000);
  });

  it("consolida Entradas x Saídas (Sobras), Saldos Bancários e Notinhas", () => {
    const contas: ContaBancaria[] = [
      {
        id: "c1",
        empresa_id: "emp-1",
        nome: "Conta Sicoob",
        banco: "Sicoob",
        numero_conta: "30.872-2",
        responsavel: "César",
        saldo_inicial_centavos: 200000,
        ...TS,
      },
    ];
    const notinhas: Notinha[] = [
      {
        id: "n1",
        empresa_id: "emp-1",
        data_lancamento: "2026-12-02",
        competencia: "2026-12",
        cliente_descricao: "João Balcão",
        tipo: "a_prazo",
        valor_centavos: 90000,
        observacao: null,
        ...TS,
      },
      {
        id: "n2",
        empresa_id: "emp-1",
        data_lancamento: "2026-12-12",
        competencia: "2026-12",
        cliente_descricao: "João Balcão",
        tipo: "pagamento",
        valor_centavos: 40000,
        observacao: null,
        ...TS,
      },
    ];

    const resumo = calcularEntradasSaidas({
      lancamentos,
      categorias: MOCK_CATEGORIAS,
      contas,
      notinhas,
      competencia: "2026-12",
    });

    expect(resumo.totalEntradasCentavos).toBe(1000000);
    expect(resumo.totalSaidasCentavos).toBe(550000);
    expect(resumo.sobrasCentavos).toBe(450000);
    // Saldo bancário considera apenas lançamentos pagos: 200.000 + 1.000.000 - (340.000 + 150.000) = 710.000
    expect(resumo.contasSaldos[0]?.saldoFinalCentavos).toBe(710000);
    expect(resumo.notinhasResumo.saldoEmAbertoCentavos).toBe(50000);
  });

  it("interpreta linhas coladas direto do Excel (TSV com cabeçalho)", () => {
    const tsv = [
      "DATA\tDESCRIÇÃO\tFAVORECIDO\tVALOR\tFORMA DE PAGAMENTO",
      "05/12/2026\tCompra insumos\tCasa Dantas\tR$ 1.450,50\tPIX",
      "12/12/2026\tEnergia elétrica\tCEMIG\t320,00\tBoleto",
      "TOTAL\t\t\t1.770,50\t",
    ].join("\n");

    const importadas = parseImportacaoPlanilha(tsv, "despesa", "2026-12");
    expect(importadas).toHaveLength(2);
    expect(importadas[0]?.valida).toBe(true);
    expect(importadas[0]?.valor_centavos).toBe(145050);
    expect(importadas[0]?.forma_pagamento).toBe("pix");
    expect(importadas[1]?.forma_pagamento).toBe("boleto");
  });
});
