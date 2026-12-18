import { parseMoedaInput } from "@/lib/money";
import type { ConfiguracaoFinanceira } from "@/lib/configuracao-financeira";
import type {
  Categoria,
  ContaBancaria,
  FormaPagamento,
  GrupoDre,
  Lancamento,
  Notinha,
  TipoLancamento,
} from "@/types/database";

export type RegimeDre = "competencia" | "caixa";

export const FORMA_PAGAMENTO_LABELS: Record<FormaPagamento, string> = {
  pix: "PIX",
  dinheiro: "Dinheiro / À vista",
  cartao_credito: "Cartão de Crédito",
  cartao_debito: "Cartão de Débito",
  boleto: "Boleto",
  cheque: "Cheque",
  deposito: "Depósito / Transf.",
  notinha: "Notinha / A prazo",
  outro: "Outro",
};

export const GRUPO_DRE_LABELS: Record<GrupoDre, string> = {
  receita_bruta: "Receita Operacional Bruta",
  imposto_receita: "(-) Impostos sobre Receita",
  deducao_receita: "(-) Deduções da Receita",
  custo_operacional: "(-) Custos Operacionais (CMV/CPV/CSP)",
  despesa_operacional: "(-) Despesas Operacionais",
  depreciacao: "(-) Depreciação e Amortização",
  receita_financeira: "(+) Receita Financeira",
  despesa_financeira: "(-) Despesas Financeiras",
  tributo_lucro: "(-) Tributos sobre o Lucro (IRPJ/CSLL)",
};

export interface DreDetalheItem {
  chave: string;
  rotulo: string;
  valoresPorMes: Record<string, number>;
  acumuladoCentavos: number;
}

export interface DreLinha {
  codigo: string;
  titulo: string;
  tipo: "entrada" | "deducao" | "subtotal" | "resultado";
  valoresPorMes: Record<string, number>;
  acumuladoCentavos: number;
  margemSobRobPct: number | null;
  detalhes?: DreDetalheItem[];
}

export interface DreCalculada {
  meses: string[];
  regime: RegimeDre;
  linhas: DreLinha[];
  resumoAcumulado: {
    receitaBrutaCentavos: number;
    receitaLiquidaCentavos: number;
    margemContribuicaoCentavos: number;
    ebitdaCentavos: number;
    lucroLiquidoCentavos: number;
    margemLiquidaPct: number;
  };
}

export function formatarCompetenciaCurta(competencia: string): string {
  const [ano, mes] = competencia.split("-");
  const nomes = [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
  ];
  const idx = Number(mes) - 1;
  if (!ano || Number.isNaN(idx) || idx < 0 || idx > 11) return competencia;
  return `${nomes[idx]}/${ano.slice(2)}`;
}

export function formatarCompetenciaExtenso(competencia: string): string {
  const [ano, mes] = competencia.split("-");
  const nomes = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
  ];
  const idx = Number(mes) - 1;
  if (!ano || Number.isNaN(idx) || idx < 0 || idx > 11) return competencia;
  return `${nomes[idx]} de ${ano}`;
}

function criarMapaMesesZerado(meses: string[]): Record<string, number> {
  const mapa: Record<string, number> = {};
  for (const m of meses) {
    mapa[m] = 0;
  }
  return mapa;
}

function somarValoresMapa(mapa: Record<string, number>, meses: string[]): number {
  let soma = 0;
  for (const m of meses) {
    soma += mapa[m] ?? 0;
  }
  return soma;
}

/**
 * Calcula a DRE completa de 15 linhas (idêntica ao padrão executivo da Labor Consultoria)
 * a partir dos lançamentos não arquivados e suas categorias.
 */
export function calcularDre(params: {
  lancamentos: Lancamento[];
  categorias: Categoria[];
  meses: string[];
  regime?: RegimeDre;
  configuracao?: ConfiguracaoFinanceira;
}): DreCalculada {
  const { lancamentos, categorias, meses, regime = "competencia", configuracao } = params;
  const mesesSet = new Set(meses);
  const catMap = new Map<string, Categoria>();
  for (const c of categorias) {
    catMap.set(c.id, c);
  }

  const gruposPorMes: Record<GrupoDre, Record<string, number>> = {
    receita_bruta: criarMapaMesesZerado(meses),
    imposto_receita: criarMapaMesesZerado(meses),
    deducao_receita: criarMapaMesesZerado(meses),
    custo_operacional: criarMapaMesesZerado(meses),
    despesa_operacional: criarMapaMesesZerado(meses),
    depreciacao: criarMapaMesesZerado(meses),
    receita_financeira: criarMapaMesesZerado(meses),
    despesa_financeira: criarMapaMesesZerado(meses),
    tributo_lucro: criarMapaMesesZerado(meses),
  };

  // Detalhamento da Receita Bruta por forma de pagamento (igual ao DRE_Desdobrado das planilhas)
  const robPorForma = new Map<FormaPagamento, Record<string, number>>();
  // Detalhamento por categoria dentro de cada grupo
  const detalhePorGrupo = new Map<GrupoDre, Map<string, DreDetalheItem>>();
  const cartaoLancado = new Set<string>();
  const vendasCartao = criarMapaMesesZerado(meses);

  for (const l of lancamentos) {
    if (l.arquivado_em !== null) continue;
    if (regime === "caixa" && l.status !== "pago") continue;

    const mesRef =
      regime === "caixa" ? l.data_lancamento.slice(0, 7) : l.competencia;
    if (!mesesSet.has(mesRef)) continue;

    if (l.tipo === "receita" && ["cartao_credito", "cartao_debito"].includes(l.forma_pagamento)) {
      vendasCartao[mesRef] += l.valor_centavos;
    }
    if (l.tipo === "despesa" && /taxa.*(cart[aã]o|maquininha)/i.test(catMap.get(l.categoria_id)?.nome ?? "")) {
      cartaoLancado.add(mesRef);
    }

    const cat = catMap.get(l.categoria_id);
    const grupo: GrupoDre =
      cat?.grupo_dre ??
      (l.tipo === "receita" ? "receita_bruta" : "despesa_operacional");

    gruposPorMes[grupo][mesRef] =
      (gruposPorMes[grupo][mesRef] ?? 0) + l.valor_centavos;

    if (grupo === "receita_bruta") {
      const mapaForma =
        robPorForma.get(l.forma_pagamento) ?? criarMapaMesesZerado(meses);
      mapaForma[mesRef] = (mapaForma[mesRef] ?? 0) + l.valor_centavos;
      robPorForma.set(l.forma_pagamento, mapaForma);
    }

    const catId = cat?.id ?? grupo;
    const catNome = cat?.nome ?? GRUPO_DRE_LABELS[grupo];
    let mapaGrupo = detalhePorGrupo.get(grupo);
    if (!mapaGrupo) {
      mapaGrupo = new Map();
      detalhePorGrupo.set(grupo, mapaGrupo);
    }
    let item = mapaGrupo.get(catId);
    if (!item) {
      item = {
        chave: catId,
        rotulo: catNome,
        valoresPorMes: criarMapaMesesZerado(meses),
        acumuladoCentavos: 0,
      };
      mapaGrupo.set(catId, item);
    }
    item.valoresPorMes[mesRef] =
      (item.valoresPorMes[mesRef] ?? 0) + l.valor_centavos;
    item.acumuladoCentavos += l.valor_centavos;
  }

  const robAcum = somarValoresMapa(gruposPorMes.receita_bruta, meses);
  const calcMargem = (valor: number): number | null =>
    robAcum > 0 ? Number(((valor / robAcum) * 100).toFixed(1)) : null;

  function adicionarEstimativa(grupo: GrupoDre, chave: string, rotulo: string, mes: string, valor: number) {
    if (valor <= 0) return;
    gruposPorMes[grupo][mes] += valor;
    const mapa = detalhePorGrupo.get(grupo) ?? new Map<string, DreDetalheItem>();
    const item = mapa.get(chave) ?? { chave, rotulo, valoresPorMes: criarMapaMesesZerado(meses), acumuladoCentavos: 0 };
    item.valoresPorMes[mes] += valor;
    item.acumuladoCentavos += valor;
    mapa.set(chave, item);
    detalhePorGrupo.set(grupo, mapa);
  }

  // As estimativas aparecem apenas nos meses sem lançamento real correspondente.
  for (const mes of meses) {
    if (!cartaoLancado.has(mes)) {
      adicionarEstimativa("deducao_receita", "estimativa-cartao", "Taxa de cartão estimada", mes,
        Math.round(vendasCartao[mes] * (configuracao?.cartaoPercentual ?? 0) / 100));
    }
  }

  // Subtotais mês a mês
  const rolMes = criarMapaMesesZerado(meses);
  const mcMes = criarMapaMesesZerado(meses);
  const ebitdaMes = criarMapaMesesZerado(meses);
  const ebitMes = criarMapaMesesZerado(meses);
  const lairMes = criarMapaMesesZerado(meses);
  const llMes = criarMapaMesesZerado(meses);

  for (const m of meses) {
    rolMes[m] =
      gruposPorMes.receita_bruta[m] -
      gruposPorMes.imposto_receita[m] -
      gruposPorMes.deducao_receita[m];
    mcMes[m] = rolMes[m] - gruposPorMes.custo_operacional[m];
    ebitdaMes[m] = mcMes[m] - gruposPorMes.despesa_operacional[m];
    if (gruposPorMes.depreciacao[m] === 0) {
      adicionarEstimativa("depreciacao", "estimativa-depreciacao", "Depreciação estimada", m,
        Math.round(Math.max(0, ebitdaMes[m]) * (configuracao?.depreciacaoPercentual ?? 0) / 100));
    }
    ebitMes[m] = ebitdaMes[m] - gruposPorMes.depreciacao[m];
    lairMes[m] =
      ebitMes[m] +
      gruposPorMes.receita_financeira[m] -
      gruposPorMes.despesa_financeira[m];
    llMes[m] = lairMes[m] - gruposPorMes.tributo_lucro[m];
  }

  const detalhesRob: DreDetalheItem[] = Array.from(robPorForma.entries())
    .map(([forma, valoresPorMes]) => ({
      chave: `forma-${forma}`,
      rotulo: FORMA_PAGAMENTO_LABELS[forma],
      valoresPorMes,
      acumuladoCentavos: somarValoresMapa(valoresPorMes, meses),
    }))
    .sort((a, b) => b.acumuladoCentavos - a.acumuladoCentavos);

  const obterDetalhes = (grupo: GrupoDre): DreDetalheItem[] =>
    Array.from(detalhePorGrupo.get(grupo)?.values() ?? []).sort(
      (a, b) => b.acumuladoCentavos - a.acumuladoCentavos
    );

  const impAcum = somarValoresMapa(gruposPorMes.imposto_receita, meses);
  const dedAcum = somarValoresMapa(gruposPorMes.deducao_receita, meses);
  const rolAcum = somarValoresMapa(rolMes, meses);
  const custoAcum = somarValoresMapa(gruposPorMes.custo_operacional, meses);
  const mcAcum = somarValoresMapa(mcMes, meses);
  const despOpAcum = somarValoresMapa(gruposPorMes.despesa_operacional, meses);
  const ebitdaAcum = somarValoresMapa(ebitdaMes, meses);
  const deprAcum = somarValoresMapa(gruposPorMes.depreciacao, meses);
  const ebitAcum = somarValoresMapa(ebitMes, meses);
  const recFinAcum = somarValoresMapa(gruposPorMes.receita_financeira, meses);
  const despFinAcum = somarValoresMapa(gruposPorMes.despesa_financeira, meses);
  const lairAcum = somarValoresMapa(lairMes, meses);
  const tribAcum = somarValoresMapa(gruposPorMes.tributo_lucro, meses);
  const llAcum = somarValoresMapa(llMes, meses);

  const negarMapa = (mapa: Record<string, number>): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const m of meses) {
      const v = mapa[m] ?? 0;
      out[m] = v === 0 ? 0 : -v;
    }
    return out;
  };

  const negarDetalhes = (itens: DreDetalheItem[]): DreDetalheItem[] =>
    itens.map((it) => ({
      ...it,
      valoresPorMes: negarMapa(it.valoresPorMes),
      acumuladoCentavos:
        it.acumuladoCentavos === 0 ? 0 : -it.acumuladoCentavos,
    }));

  const linhas: DreLinha[] = [
    {
      codigo: "01",
      titulo: "Receita Operacional Bruta (ROB)",
      tipo: "entrada",
      valoresPorMes: gruposPorMes.receita_bruta,
      acumuladoCentavos: robAcum,
      margemSobRobPct: robAcum > 0 ? 100 : null,
      detalhes: detalhesRob,
    },
    {
      codigo: "02",
      titulo: "(-) Impostos sobre Receita",
      tipo: "deducao",
      valoresPorMes: negarMapa(gruposPorMes.imposto_receita),
      acumuladoCentavos: impAcum === 0 ? 0 : -impAcum,
      margemSobRobPct: calcMargem(-impAcum),
      detalhes: negarDetalhes(obterDetalhes("imposto_receita")),
    },
    {
      codigo: "03",
      titulo: "(-) Deduções da Receita (Taxas / Comissões)",
      tipo: "deducao",
      valoresPorMes: negarMapa(gruposPorMes.deducao_receita),
      acumuladoCentavos: dedAcum === 0 ? 0 : -dedAcum,
      margemSobRobPct: calcMargem(-dedAcum),
      detalhes: negarDetalhes(obterDetalhes("deducao_receita")),
    },
    {
      codigo: "04",
      titulo: "(=) Receita Operacional Líquida (ROL)",
      tipo: "subtotal",
      valoresPorMes: rolMes,
      acumuladoCentavos: rolAcum,
      margemSobRobPct: calcMargem(rolAcum),
    },
    {
      codigo: "05",
      titulo: "(-) Custos Operacionais (CMV / CPV / CSP)",
      tipo: "deducao",
      valoresPorMes: negarMapa(gruposPorMes.custo_operacional),
      acumuladoCentavos: custoAcum === 0 ? 0 : -custoAcum,
      margemSobRobPct: calcMargem(-custoAcum),
      detalhes: negarDetalhes(obterDetalhes("custo_operacional")),
    },
    {
      codigo: "06",
      titulo: "(=) Margem de Contribuição (Lucro Bruto)",
      tipo: "subtotal",
      valoresPorMes: mcMes,
      acumuladoCentavos: mcAcum,
      margemSobRobPct: calcMargem(mcAcum),
    },
    {
      codigo: "07",
      titulo: "(-) Despesas Operacionais (Fixas, RH e Gerais)",
      tipo: "deducao",
      valoresPorMes: negarMapa(gruposPorMes.despesa_operacional),
      acumuladoCentavos: despOpAcum === 0 ? 0 : -despOpAcum,
      margemSobRobPct: calcMargem(-despOpAcum),
      detalhes: negarDetalhes(obterDetalhes("despesa_operacional")),
    },
    {
      codigo: "08",
      titulo: "(=) EBITDA (Geração Operacional de Caixa)",
      tipo: "subtotal",
      valoresPorMes: ebitdaMes,
      acumuladoCentavos: ebitdaAcum,
      margemSobRobPct: calcMargem(ebitdaAcum),
    },
    {
      codigo: "09",
      titulo: "(-) Depreciação e Amortização",
      tipo: "deducao",
      valoresPorMes: negarMapa(gruposPorMes.depreciacao),
      acumuladoCentavos: deprAcum === 0 ? 0 : -deprAcum,
      margemSobRobPct: calcMargem(-deprAcum),
      detalhes: negarDetalhes(obterDetalhes("depreciacao")),
    },
    {
      codigo: "10",
      titulo: "(=) EBIT (Lucro Operacional)",
      tipo: "subtotal",
      valoresPorMes: ebitMes,
      acumuladoCentavos: ebitAcum,
      margemSobRobPct: calcMargem(ebitAcum),
    },
    {
      codigo: "11",
      titulo: "(+) Receitas Financeiras",
      tipo: "entrada",
      valoresPorMes: gruposPorMes.receita_financeira,
      acumuladoCentavos: recFinAcum,
      margemSobRobPct: calcMargem(recFinAcum),
      detalhes: obterDetalhes("receita_financeira"),
    },
    {
      codigo: "12",
      titulo: "(-) Despesas Financeiras (Tarifas e Juros)",
      tipo: "deducao",
      valoresPorMes: negarMapa(gruposPorMes.despesa_financeira),
      acumuladoCentavos: despFinAcum === 0 ? 0 : -despFinAcum,
      margemSobRobPct: calcMargem(-despFinAcum),
      detalhes: negarDetalhes(obterDetalhes("despesa_financeira")),
    },
    {
      codigo: "13",
      titulo: "(=) Lucro Antes do IR e CSLL (LAIR)",
      tipo: "subtotal",
      valoresPorMes: lairMes,
      acumuladoCentavos: lairAcum,
      margemSobRobPct: calcMargem(lairAcum),
    },
    {
      codigo: "14",
      titulo: "(-) Tributos sobre o Lucro (IRPJ / CSLL)",
      tipo: "deducao",
      valoresPorMes: negarMapa(gruposPorMes.tributo_lucro),
      acumuladoCentavos: tribAcum === 0 ? 0 : -tribAcum,
      margemSobRobPct: calcMargem(-tribAcum),
      detalhes: negarDetalhes(obterDetalhes("tributo_lucro")),
    },
    {
      codigo: "15",
      titulo: "(=) Lucro / Resultado Líquido do Período",
      tipo: "resultado",
      valoresPorMes: llMes,
      acumuladoCentavos: llAcum,
      margemSobRobPct: calcMargem(llAcum),
    },
  ];

  return {
    meses,
    regime,
    linhas,
    resumoAcumulado: {
      receitaBrutaCentavos: robAcum,
      receitaLiquidaCentavos: rolAcum,
      margemContribuicaoCentavos: mcAcum,
      ebitdaCentavos: ebitdaAcum,
      lucroLiquidoCentavos: llAcum,
      margemLiquidaPct: calcMargem(llAcum) ?? 0,
    },
  };
}

// -----------------------------------------------------------------------------
// Relatório ENT X SAI ("Finalizando o Período" + Saldos Bancários + Notinhas)
// -----------------------------------------------------------------------------
export interface ResumoEntradasSaidas {
  competencia: string;
  entradasPorForma: { forma: FormaPagamento; label: string; valorCentavos: number }[];
  saidasPorCategoria: { categoriaId: string; nome: string; valorCentavos: number }[];
  totalEntradasCentavos: number;
  totalSaidasCentavos: number;
  sobrasCentavos: number;
  pendentesReceberCentavos: number;
  pendentesPagarCentavos: number;
  contasSaldos: {
    conta: ContaBancaria;
    entradasMesCentavos: number;
    saidasMesCentavos: number;
    saldoFinalCentavos: number;
  }[];
  notinhasResumo: {
    totalAPrazoCentavos: number;
    totalPagoCentavos: number;
    saldoEmAbertoCentavos: number;
  };
}

export function calcularEntradasSaidas(params: {
  lancamentos: Lancamento[];
  categorias: Categoria[];
  contas: ContaBancaria[];
  notinhas: Notinha[];
  competencia: string;
}): ResumoEntradasSaidas {
  const { lancamentos, categorias, contas, notinhas, competencia } = params;
  const catMap = new Map<string, string>();
  for (const c of categorias) {
    catMap.set(c.id, c.nome);
  }

  const entradasFormaMap = new Map<FormaPagamento, number>();
  const saidasCatMap = new Map<string, number>();

  let totalEntradasCentavos = 0;
  let totalSaidasCentavos = 0;
  let pendentesReceberCentavos = 0;
  let pendentesPagarCentavos = 0;

  for (const l of lancamentos) {
    if (l.arquivado_em !== null) continue;
    if (l.competencia !== competencia) continue;

    if (l.tipo === "receita") {
      if (l.status === "pendente") {
        pendentesReceberCentavos += l.valor_centavos;
      }
      totalEntradasCentavos += l.valor_centavos;
      entradasFormaMap.set(
        l.forma_pagamento,
        (entradasFormaMap.get(l.forma_pagamento) ?? 0) + l.valor_centavos
      );
    } else {
      if (l.status === "pendente") {
        pendentesPagarCentavos += l.valor_centavos;
      }
      totalSaidasCentavos += l.valor_centavos;
      saidasCatMap.set(
        l.categoria_id,
        (saidasCatMap.get(l.categoria_id) ?? 0) + l.valor_centavos
      );
    }
  }

  const entradasPorForma = Array.from(entradasFormaMap.entries())
    .map(([forma, valorCentavos]) => ({
      forma,
      label: FORMA_PAGAMENTO_LABELS[forma],
      valorCentavos,
    }))
    .sort((a, b) => b.valorCentavos - a.valorCentavos);

  const saidasPorCategoria = Array.from(saidasCatMap.entries())
    .map(([categoriaId, valorCentavos]) => ({
      categoriaId,
      nome: catMap.get(categoriaId) ?? "Outras Saídas",
      valorCentavos,
    }))
    .sort((a, b) => b.valorCentavos - a.valorCentavos);

  const contasSaldos = contas
    .filter((c) => c.arquivado_em === null)
    .map((conta) => {
      let entradasAteMes = 0;
      let saidasAteMes = 0;
      let entradasMesCentavos = 0;
      let saidasMesCentavos = 0;

      for (const l of lancamentos) {
        if (l.arquivado_em !== null || l.status !== "pago") continue;
        if (l.conta_bancaria_id !== conta.id) continue;
        if (l.competencia <= competencia) {
          if (l.tipo === "receita") entradasAteMes += l.valor_centavos;
          else saidasAteMes += l.valor_centavos;
        }
        if (l.competencia === competencia) {
          if (l.tipo === "receita") entradasMesCentavos += l.valor_centavos;
          else saidasMesCentavos += l.valor_centavos;
        }
      }

      return {
        conta,
        entradasMesCentavos,
        saidasMesCentavos,
        saldoFinalCentavos:
          conta.saldo_inicial_centavos + entradasAteMes - saidasAteMes,
      };
    });

  let totalAPrazoCentavos = 0;
  let totalPagoCentavos = 0;
  for (const n of notinhas) {
    if (n.arquivado_em !== null) continue;
    if (n.competencia > competencia) continue;
    if (n.tipo === "a_prazo") totalAPrazoCentavos += n.valor_centavos;
    else totalPagoCentavos += n.valor_centavos;
  }

  return {
    competencia,
    entradasPorForma,
    saidasPorCategoria,
    totalEntradasCentavos,
    totalSaidasCentavos,
    sobrasCentavos: totalEntradasCentavos - totalSaidasCentavos,
    pendentesReceberCentavos,
    pendentesPagarCentavos,
    contasSaldos,
    notinhasResumo: {
      totalAPrazoCentavos,
      totalPagoCentavos,
      saldoEmAbertoCentavos: totalAPrazoCentavos - totalPagoCentavos,
    },
  };
}

// -----------------------------------------------------------------------------
// Importador Inteligente de Planilhas RXD (Colar direto do Excel TSV ou CSV)
// -----------------------------------------------------------------------------
export interface LinhaImportadaPreview {
  indiceLinha: number;
  valida: boolean;
  erro?: string;
  data_lancamento: string;
  competencia: string;
  tipo: TipoLancamento;
  descricao: string;
  favorecido: string;
  valor_centavos: number;
  forma_pagamento: FormaPagamento;
  observacao: string;
}

function normalizarDataPlanilha(bruto: string, anoPadrao = "2026"): string | null {
  const limpo = bruto.trim();
  if (!limpo) return null;

  // ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpo)) {
    return limpo;
  }

  // DD/MM/YYYY ou DD/MM/YY ou DD/MM
  const m = /^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?$/.exec(limpo);
  if (!m) return null;

  const dia = m[1].padStart(2, "0");
  const mes = m[2].padStart(2, "0");
  let ano = m[3] ?? anoPadrao;
  if (ano.length === 2) {
    ano = `20${ano}`;
  }

  const numMes = Number(mes);
  const numDia = Number(dia);
  if (numMes < 1 || numMes > 12 || numDia < 1 || numDia > 31) return null;

  return `${ano}-${mes}-${dia}`;
}

export function inferirFormaPagamento(texto: string): FormaPagamento {
  const t = texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (t.includes("pix")) return "pix";
  if (t.includes("dinheiro") || t.includes("vista") || t.includes("especie"))
    return "dinheiro";
  if (t.includes("debito")) return "cartao_debito";
  if (t.includes("credito") || t.includes("cartao")) return "cartao_credito";
  if (t.includes("boleto")) return "boleto";
  if (t.includes("cheque")) return "cheque";
  if (t.includes("deposito") || t.includes("transf")) return "deposito";
  if (t.includes("notinha") || t.includes("prazo")) return "notinha";
  return "outro";
}

function dividirLinhaCsvOuTsv(linha: string, delimitador: string): string[] {
  const resultado: string[] = [];
  let atual = "";
  let emAspas = false;

  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (ch === '"') {
      if (emAspas && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else {
        emAspas = !emAspas;
      }
    } else if (ch === delimitador && !emAspas) {
      resultado.push(atual.trim());
      atual = "";
    } else {
      atual += ch;
    }
  }
  resultado.push(atual.trim());
  return resultado;
}

/**
 * Converte linhas coladas do Excel (separadas por TAB) ou arquivos CSV (`;` ou `,`)
 * detectando automaticamente cabeçalhos das planilhas RECEITAS e DESPESAS da Labor.
 */
export function parseImportacaoPlanilha(
  texto: string,
  tipoPadrao: TipoLancamento,
  competenciaPadrao: string
): LinhaImportadaPreview[] {
  const linhasBrutas = texto
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (linhasBrutas.length === 0) return [];

  const primeira = linhasBrutas[0];
  const delimitador = primeira.includes("\t")
    ? "\t"
    : primeira.includes(";")
      ? ";"
      : ",";

  const matriz = linhasBrutas.map((l) => dividirLinhaCsvOuTsv(l, delimitador));
  const cabecalhoCand = matriz[0].map((c) =>
    c
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
  );

  const temCabecalho = cabecalhoCand.some(
    (c) =>
      c.includes("data") ||
      c.includes("descri") ||
      c.includes("valor") ||
      c.includes("favorecido")
  );

  let idxData = 0;
  let idxDesc = 1;
  let idxFav = -1;
  let idxValor = 2;
  let idxForma = 3;
  let idxObs = 4;

  if (temCabecalho) {
    idxData = cabecalhoCand.findIndex((c) => c.includes("data"));
    idxDesc = cabecalhoCand.findIndex(
      (c) => c.includes("descri") || c.includes("historico")
    );
    idxFav = cabecalhoCand.findIndex(
      (c) => c.includes("favorecido") || c.includes("fornecedor") || c.includes("cliente")
    );
    idxValor = cabecalhoCand.findIndex((c) => c.includes("valor"));
    idxForma = cabecalhoCand.findIndex(
      (c) => c.includes("forma") || c.includes("pag")
    );
    idxObs = cabecalhoCand.findIndex((c) => c.includes("obs"));
  }

  const inicio = temCabecalho ? 1 : 0;
  const anoPadrao = competenciaPadrao.slice(0, 4) || "2026";
  const saida: LinhaImportadaPreview[] = [];

  for (let i = inicio; i < matriz.length; i++) {
    const cols = matriz[i];
    if (cols.every((c) => !c)) continue;

    const dataBruta = idxData >= 0 ? cols[idxData] ?? "" : cols[0] ?? "";
    const descBruta =
      idxDesc >= 0 ? cols[idxDesc] ?? "" : cols[1] ?? "Lançamento importado";
    const favBruto = idxFav >= 0 ? cols[idxFav] ?? "" : "";
    const valorBruto = idxValor >= 0 ? cols[idxValor] ?? "" : cols[2] ?? "";
    const formaBruta = idxForma >= 0 ? cols[idxForma] ?? "" : "";
    const obsBruta = idxObs >= 0 ? cols[idxObs] ?? "" : "";

    // Ignora linhas de subtotal/total comuns no fim das planilhas Excel
    if (
      descBruta.toLowerCase().startsWith("total") ||
      dataBruta.toLowerCase().startsWith("total")
    ) {
      continue;
    }

    const dataIso = normalizarDataPlanilha(dataBruta, anoPadrao);
    const valorCentavos = parseMoedaInput(valorBruto);

    if (!dataIso) {
      saida.push({
        indiceLinha: i + 1,
        valida: false,
        erro: `Data inválida ("${dataBruta || "vazia"}")`,
        data_lancamento: `${competenciaPadrao}-01`,
        competencia: competenciaPadrao,
        tipo: tipoPadrao,
        descricao: descBruta || "Sem descrição",
        favorecido: favBruto,
        valor_centavos: Math.abs(valorCentavos ?? 0),
        forma_pagamento: inferirFormaPagamento(formaBruta),
        observacao: obsBruta,
      });
      continue;
    }

    if (valorCentavos === null || valorCentavos === 0) {
      saida.push({
        indiceLinha: i + 1,
        valida: false,
        erro: `Valor inválido ("${valorBruto || "vazio"}")`,
        data_lancamento: dataIso,
        competencia: dataIso.slice(0, 7),
        tipo: tipoPadrao,
        descricao: descBruta || "Sem descrição",
        favorecido: favBruto,
        valor_centavos: 0,
        forma_pagamento: inferirFormaPagamento(formaBruta),
        observacao: obsBruta,
      });
      continue;
    }

    saida.push({
      indiceLinha: i + 1,
      valida: true,
      data_lancamento: dataIso,
      competencia: dataIso.slice(0, 7),
      tipo: valorCentavos < 0 ? "despesa" : tipoPadrao,
      descricao: descBruta.trim() || "Lançamento importado",
      favorecido: favBruto.trim(),
      valor_centavos: Math.abs(valorCentavos),
      forma_pagamento: inferirFormaPagamento(formaBruta),
      observacao: obsBruta.trim(),
    });
  }

  return saida;
}
