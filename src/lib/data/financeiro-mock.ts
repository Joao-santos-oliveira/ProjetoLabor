import type {
  Categoria,
  ContaBancaria,
  FormaPagamento,
  GrupoDre,
  LancamentoComRelacoes,
  Notinha,
  TipoLancamento,
  TipoNotinha,
} from "@/types/database";

/**
 * Dados de demonstração baseados nas DUAS planilhas reais enviadas:
 *  - Empresa 1 (emp-1): aba RECEITAS (vendas PIX/Cartão/Dinheiro/Notinhas), DESPESAS e NOTINHAS de Dezembro/2026.
 *  - Empresa 2 (emp-2): aba RECEITAS (hospedagem), DESPESAS (favorecido + responsável Júnior/César),
 *    ENT X SAI (contas Sicoob e Nubank) e histórico mensal da aba "DRE 1Q_22" (Ago–Nov).
 */

const BASE_TS = {
  criado_em: "2026-12-01T10:00:00.000Z",
  atualizado_em: "2026-12-01T10:00:00.000Z",
  arquivado_em: null,
};

function cat(
  id: string,
  nome: string,
  tipo: TipoLancamento,
  grupo_dre: GrupoDre
): Categoria {
  return { id, nome, tipo, grupo_dre, padrao: true, ...BASE_TS };
}

export const MOCK_CATEGORIAS: Categoria[] = [
  cat("cat-rec-vendas", "Vendas de Produtos e Mercadorias", "receita", "receita_bruta"),
  cat("cat-rec-hospedagem", "Hospedagem e Diárias", "receita", "receita_bruta"),
  cat("cat-rec-servicos", "Prestação de Serviços e Projetos", "receita", "receita_bruta"),
  cat("cat-rec-notinhas", "Recebimento de Notinhas / Crediário", "receita", "receita_bruta"),
  cat("cat-imp-simples", "Simples Nacional / DARF sobre Vendas", "despesa", "imposto_receita"),
  cat("cat-ded-cartao", "Taxas de Cartão e Maquininha", "despesa", "deducao_receita"),
  cat("cat-ded-comissao", "Comissões sobre Vendas", "despesa", "deducao_receita"),
  cat("cat-cus-cmv", "Fornecedores e Mercadorias (CMV / CPV)", "despesa", "custo_operacional"),
  cat("cat-cus-insumos", "Insumos e Compras Operacionais", "despesa", "custo_operacional"),
  cat("cat-cus-animais", "Compra de Animais e Insumos Rurais", "despesa", "custo_operacional"),
  cat("cat-desp-rh", "Recursos Humanos e Pagamento de Colaboradores", "despesa", "despesa_operacional"),
  cat("cat-desp-labor", "Consultoria Labor", "despesa", "despesa_operacional"),
  cat("cat-desp-aluguel", "Aluguel e Condomínio", "despesa", "despesa_operacional"),
  cat("cat-desp-utilidades", "Energia Elétrica e Água", "despesa", "despesa_operacional"),
  cat("cat-desp-telecom", "Internet, Telefonia e Sistemas", "despesa", "despesa_operacional"),
  cat("cat-desp-combustivel", "Combustível e Transporte", "despesa", "despesa_operacional"),
  cat("cat-desp-pousada", "Despesas e Compras da Pousada", "despesa", "despesa_operacional"),
  cat("cat-desp-gerais", "Despesas Fixas e Gerais", "despesa", "despesa_operacional"),
  cat("cat-depr", "Depreciação de Veículos e Máquinas", "despesa", "depreciacao"),
  cat("cat-rec-fin", "Rendimentos e Receitas Financeiras", "receita", "receita_financeira"),
  cat("cat-desp-fin", "Tarifas Bancárias e Juros", "despesa", "despesa_financeira"),
  cat("cat-trib-lucro", "IRPJ e CSLL sobre o Lucro", "despesa", "tributo_lucro"),
];

export function getMockContasBancarias(): ContaBancaria[] {
  return [
    {
      id: "conta-1",
      empresa_id: "emp-1",
      nome: "Santander",
      banco: "Santander",
      numero_conta: "130060700",
      responsavel: "Empresa 1",
      saldo_inicial_centavos: 0,
      ...BASE_TS,
    },
    {
      id: "conta-2",
      empresa_id: "emp-1",
      nome: "Sicredi",
      banco: "Sicredi",
      numero_conta: "56659-9",
      responsavel: "Empresa 1",
      saldo_inicial_centavos: 0,
      ...BASE_TS,
    },
    {
      id: "conta-3",
      empresa_id: "emp-2",
      nome: "Conta César — Sicoob",
      banco: "Sicoob",
      numero_conta: "30.872-2",
      responsavel: "César",
      saldo_inicial_centavos: 0,
      ...BASE_TS,
    },
    {
      id: "conta-4",
      empresa_id: "emp-2",
      nome: "Conta Júnior — Nubank",
      banco: "Nubank",
      numero_conta: "464468897-0",
      responsavel: "Júnior",
      saldo_inicial_centavos: 0,
      ...BASE_TS,
    },
  ];
}

interface Seed {
  empresa: string;
  cat: string;
  conta: string | null;
  tipo: TipoLancamento;
  data: string;
  desc: string;
  fav: string;
  valor: number; // em reais, convertido para centavos abaixo
  forma: FormaPagamento;
  pago?: boolean;
  parcela?: string | null;
  obs?: string | null;
}

const c = (reais: number) => Math.round(reais * 100);

function montarSeeds(): Seed[] {
  const seeds: Seed[] = [];

  // ---------------- EMPRESA 1 — aba RECEITAS (Dez/2026) ----------------
  // [dia, pix, cartão, dinheiro, notinha]
  const vendas: [number, number, number, number, number][] = [
    [1, 119.13, 37.77, 113.7, 149.65],
    [2, 1770.45, 72.25, 814.9, 383.14],
    [3, 192.25, 213.94, 234.99, 258.92],
    [4, 162.44, 207.18, 98.3, 18],
    [5, 352.4, 43, 119.39, 220.25],
    [6, 182, 346.15, 1198.65, 320.05],
    [7, 76, 58.63, 156.07, 164.05],
    [8, 97.49, 45, 395.33, 87.76],
  ];
  for (const [dia, pix, cartao, dinheiro, notinha] of vendas) {
    const data = `2026-12-${String(dia).padStart(2, "0")}`;
    const base = {
      empresa: "emp-1",
      cat: "cat-rec-vendas",
      tipo: "receita" as const,
      data,
      desc: "VENDAS",
      fav: "Vendas do dia",
    };
    seeds.push({ ...base, conta: "conta-1", valor: pix, forma: "pix" });
    seeds.push({ ...base, conta: "conta-2", valor: cartao, forma: "cartao_credito" });
    seeds.push({ ...base, conta: null, valor: dinheiro, forma: "dinheiro" });
    seeds.push({
      ...base,
      conta: null,
      valor: notinha,
      forma: "notinha",
      pago: false,
      obs: "Venda anotada em notinha (a prazo)",
    });
  }

  // ---------------- EMPRESA 1 — aba DESPESAS (Dez/2026) ----------------
  const d1: [string, string, string, number, FormaPagamento, string][] = [
    ["2026-12-02", "GILSON", "cat-cus-cmv", 520.4, "pix", "PAGAMENTO"],
    ["2026-12-03", "CEASA", "cat-cus-cmv", 1000, "dinheiro", "PAGAMENTO"],
    ["2026-12-03", "CEASA", "cat-cus-cmv", 2380, "pix", "PAGAMENTO"],
    ["2026-12-03", "GASOLINA", "cat-desp-combustivel", 450, "pix", "PAGAMENTO"],
    ["2026-12-03", "ALIMENTAÇÃO", "cat-desp-gerais", 65, "pix", "PAGAMENTO"],
    ["2026-12-05", "CEBOLÃO", "cat-cus-cmv", 550.55, "cheque", "PAGAMENTO"],
    ["2026-12-05", "ALFACE", "cat-cus-cmv", 180, "outro", "PAGAMENTO"],
    ["2026-12-07", "ROMILDA", "cat-desp-gerais", 60.3, "dinheiro", "PAGAMENTO"],
    ["2026-12-07", "COPASA", "cat-desp-utilidades", 135.55, "pix", "PAGAMENTO"],
  ];
  for (const [data, fav, categoria, valor, forma, desc] of d1) {
    seeds.push({
      empresa: "emp-1",
      cat: categoria,
      conta: forma === "pix" ? "conta-1" : null,
      tipo: "despesa",
      data,
      desc,
      fav,
      valor,
      forma,
    });
  }

  // ---------------- EMPRESA 2 — aba RECEITAS (Dez/2026) ----------------
  const r2: [string, number][] = [
    ["2026-12-02", 1200],
    ["2026-12-02", 1200],
    ["2026-12-06", 1140],
    ["2026-12-10", 1100],
  ];
  for (const [data, valor] of r2) {
    seeds.push({
      empresa: "emp-2",
      cat: "cat-rec-hospedagem",
      conta: "conta-4",
      tipo: "receita",
      data,
      desc: "HOSPEDAGEM",
      fav: "Hóspede",
      valor,
      forma: "pix",
    });
  }

  // ---------------- EMPRESA 2 — aba DESPESAS (Dez/2026) ----------------
  // [data, descrição, favorecido, valor, responsável (Júnior=Nubank / César=Sicoob), categoria]
  const d2: [string, string, string, number, string, string][] = [
    ["2026-12-02", "DESPESAS POUSADA", "GIULIANO C. CASTRO", 420, "conta-4", "cat-desp-pousada"],
    ["2026-12-04", "PAGAMENTO DE FUNCIONÁRIO", "MARIA DAS DORES", 550, "conta-4", "cat-desp-rh"],
    ["2026-12-04", "COMPRA DE BEZERRA", "CRISIANO C. CASTRO", 1150, "conta-4", "cat-cus-animais"],
    ["2026-12-04", "DESPESAS POUSADA", "APARECIDA F. DE OL.", 75, "conta-4", "cat-desp-pousada"],
    ["2026-12-06", "DESPESAS POUSADA", "JOAQUIM ELOI DE OLIV", 220, "conta-4", "cat-desp-pousada"],
    ["2026-12-09", "DESPESAS POUSADA", "ILSON MESSIAS", 300, "conta-4", "cat-desp-pousada"],
    ["2026-12-09", "COMPRAS DA POUSADA", "CASA DANTAS LTDA.", 167.22, "conta-3", "cat-desp-pousada"],
    ["2026-12-10", "COMPRAS DA POUSADA", "SÔNIA TAVARES", 450, "conta-3", "cat-desp-pousada"],
    ["2026-12-10", "DESPESAS POUSADA", "CLAUDIO R. ALMEIDA", 40, "conta-3", "cat-desp-pousada"],
  ];
  for (const [data, desc, fav, valor, conta, categoria] of d2) {
    seeds.push({
      empresa: "emp-2",
      cat: categoria,
      conta,
      tipo: "despesa",
      data,
      desc,
      fav,
      valor,
      forma: "pix",
      obs: conta === "conta-4" ? "Responsável: JÚNIOR" : "Responsável: CÉSAR",
    });
  }

  // ---------------- EMPRESA 2 — histórico da aba "DRE 1Q_22" (Ago–Nov) ----------------
  const hist: [string, number, number, number, number][] = [
    // mês, ROB, custos, depreciação, desp. financeira
    ["2026-08", 77564.15, 54040.35, 2352.38, 25.69],
    ["2026-09", 47665.3, 42334.3, 533.1, 19],
    ["2026-10", 24752.22, 39637.41, 1488.51, 29.4],
    ["2026-11", 45209.26, 29067.12, 1614.21, 0],
  ];
  for (const [mes, rob, custos, depr, fin] of hist) {
    const data = `${mes}-28`;
    const base = { empresa: "emp-2", conta: null, data, forma: "outro" as const };
    seeds.push({
      ...base,
      cat: "cat-rec-hospedagem",
      tipo: "receita",
      desc: "Receita do mês (resumo da aba DRE 1Q_22)",
      fav: "Consolidado mensal",
      valor: rob,
      obs: "Total mensal importado da DRE da planilha original",
    });
    seeds.push({
      ...base,
      cat: "cat-cus-insumos",
      tipo: "despesa",
      desc: "Custos do mês (resumo da aba DRE 1Q_22)",
      fav: "Consolidado mensal",
      valor: custos,
      obs: "Total mensal importado da DRE da planilha original",
    });
    if (depr > 0) {
      seeds.push({
        ...base,
        cat: "cat-depr",
        tipo: "despesa",
        desc: "Depreciação estimada (10% do EBITDA)",
        fav: "Cálculo da planilha",
        valor: depr,
        obs: "Estimativa de 10% do EBITDA usada na planilha original (ver PEND-009)",
      });
    }
    if (fin > 0) {
      seeds.push({
        ...base,
        cat: "cat-desp-fin",
        tipo: "despesa",
        desc: "Despesas financeiras — mov. bancário",
        fav: "Bancos",
        valor: fin,
      });
    }
  }

  return seeds;
}

export function getMockLancamentos(): LancamentoComRelacoes[] {
  const catMap = new Map(MOCK_CATEGORIAS.map((x) => [x.id, x]));
  const contaMap = new Map(getMockContasBancarias().map((x) => [x.id, x.nome]));

  return montarSeeds().map((s, i) => {
    const categoria = catMap.get(s.cat);
    return {
      id: `lanc-${String(i + 1).padStart(3, "0")}`,
      empresa_id: s.empresa,
      categoria_id: s.cat,
      conta_bancaria_id: s.conta,
      tipo: s.tipo,
      data_lancamento: s.data,
      competencia: s.data.slice(0, 7),
      descricao: s.desc,
      favorecido: s.fav,
      valor_centavos: c(s.valor),
      forma_pagamento: s.forma,
      status: s.pago === false ? "pendente" : "pago",
      parcela: s.parcela ?? null,
      observacao: s.obs ?? null,
      ...BASE_TS,
      categoria_nome: categoria?.nome ?? "Geral",
      grupo_dre: categoria?.grupo_dre ?? "despesa_operacional",
      conta_bancaria_nome: s.conta ? contaMap.get(s.conta) ?? null : null,
    };
  });
}

export function getMockNotinhas(): Notinha[] {
  // Aba NOTINHAS da planilha da Empresa 1 (Dez/2026)
  const linhas: [number, TipoNotinha, number][] = [
    [1, "a_prazo", 149.65],
    [2, "pagamento", 16.48],
    [2, "pagamento", 428.58],
    [2, "a_prazo", 383.14],
    [3, "a_prazo", 258.92],
    [4, "pagamento", 224.4],
    [4, "pagamento", 527],
    [4, "a_prazo", 18],
    [5, "pagamento", 123],
    [5, "pagamento", 278],
    [5, "a_prazo", 220.25],
    [6, "a_prazo", 320.05],
    [7, "a_prazo", 154.05],
    [8, "pagamento", 65],
    [8, "a_prazo", 87.76],
  ];

  return linhas.map(([dia, tipo, valor], i) => ({
    id: `not-${String(i + 1).padStart(2, "0")}`,
    empresa_id: "emp-1",
    data_lancamento: `2026-12-${String(dia).padStart(2, "0")}`,
    competencia: "2026-12",
    cliente_descricao: tipo === "a_prazo" ? "VENDAS — Á PRAZO" : "VENDAS — PAGAMENTO",
    tipo,
    valor_centavos: c(valor),
    observacao: null,
    ...BASE_TS,
  }));
}
