import type { GrupoDre, LancamentoComRelacoes } from "@/types/database";
import { FORMA_PAGAMENTO_LABELS, GRUPO_DRE_LABELS, formatarCompetenciaExtenso, type DreLinha, type RegimeDre } from "@/lib/financeiro";
import type { Cell, Worksheet } from "exceljs";
import { readFile } from "node:fs/promises";
import path from "node:path";

const verde = "FF174C3C";
const medio = "FF28735B";
const claro = "FFF0F6F2";
const moeda = '"R$" #,##0.00;[Red]-"R$" #,##0.00';
const grupos: Partial<Record<string, GrupoDre>> = {
  "01": "receita_bruta", "02": "imposto_receita", "03": "deducao_receita",
  "05": "custo_operacional", "07": "despesa_operacional", "09": "depreciacao",
  "11": "receita_financeira", "12": "despesa_financeira", "14": "tributo_lucro",
};
const deducoes = new Set(["02", "03", "05", "07", "09", "12", "14"]);
const formulasSubtotal: Record<string, (r: (codigo: string) => number) => string> = {
  "04": r => `SUM(C${r("01")}:C${r("03")})`,
  "06": r => `C${r("04")}+C${r("05")}`,
  "08": r => `C${r("06")}+C${r("07")}`,
  "10": r => `C${r("08")}+C${r("09")}`,
  "13": r => `SUM(C${r("10")}:C${r("12")})`,
  "15": r => `C${r("13")}+C${r("14")}`,
};

function faixa(c: Cell, cor = verde, tamanho = 12) {
  c.font = { name: "Calibri", bold: true, size: tamanho, color: { argb: "FFFFFFFF" } };
  c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: cor } };
  c.alignment = { vertical: "middle" };
}
function titulo(ws: Worksheet, ultima: string, nome: string, periodo: string, logo: number) {
  ws.mergeCells(`B1:${ultima}1`);
  ws.getCell("B1").value = nome;
  faixa(ws.getCell("B1"), verde, 18);
  ws.getRow(1).height = 42;
  ws.addImage(logo, { tl: { col: 0.15, row: 0.1 }, ext: { width: 48, height: 34 } });
  ws.mergeCells(`B2:${ultima}2`);
  ws.getCell("B2").value = periodo;
  ws.getCell("B2").font = { name: "Calibri", italic: true, color: { argb: verde } };
  ws.getRow(2).height = 22;
}
function cabecalho(ws: Worksheet, linha: number, valores: string[]) {
  const r = ws.getRow(linha);
  r.values = valores;
  r.height = 25;
  r.eachCell(c => faixa(c, medio));
}
function estiloLinha(ws: Worksheet, n: number, ultima: number) {
  const r = ws.getRow(n);
  r.height = 21;
  for (let i = 1; i <= ultima; i++) {
    const c = r.getCell(i);
    c.font = { name: "Calibri", size: 11, color: { argb: "FF203B32" } };
    c.alignment = { vertical: "middle" };
    if (n % 2 === 0) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: claro } };
  }
}
function formula(ws: Worksheet, celula: string, expressao: string, resultado: number) {
  ws.getCell(celula).value = { formula: expressao, result: resultado };
  ws.getCell(celula).numFmt = moeda;
}

export async function criarArquivoFinanceiro(params: {
  empresa: string; competencia: string; lancamentos: LancamentoComRelacoes[];
  dre?: DreLinha[]; regime?: RegimeDre;
}) {
  const { Workbook } = await import("exceljs");
  const livro = new Workbook();
  livro.creator = "Labor Consultoria";
  livro.calcProperties.fullCalcOnLoad = true;
  const imagem = await readFile(path.join(process.cwd(), "public", "brand", "logo-original.png"));
  const logo = livro.addImage({ base64: "data:image/png;base64," + imagem.toString("base64"), extension: "png" });
  const periodo = `${params.empresa} · ${formatarCompetenciaExtenso(params.competencia)}`;
  const resumo = livro.addWorksheet("Financeiro");
  resumo.columns = [12, 34, 25, 22].map(width => ({ width }));
  titulo(resumo, "D", "Resumo financeiro", periodo, logo);
  cabecalho(resumo, 5, ["Indicador", "Valor"]);
  // O cabeçalho do resumo começa em B para reservar espaço ao logotipo.
  resumo.getCell("A5").value = null;
  resumo.getCell("B5").value = "Indicador";
  faixa(resumo.getCell("B5"), medio);
  resumo.getCell("C5").value = "Valor";
  faixa(resumo.getCell("C5"), medio);
  for (const [tipo, nome] of [["receita", "RECEITAS"], ["despesa", "DESPESAS"]] as const) {
    const ws = livro.addWorksheet(nome, {
      views: [{ state: "frozen", ySplit: 5 }],
      pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });
    ws.columns = [20, 17, 34, 27, 36, 48, 24, 16, 20, 48].map(width => ({ width }));
    titulo(ws, "J", nome === "RECEITAS" ? "Receitas" : "Despesas", periodo, logo);
    ws.mergeCells("B3:H3");
    ws.getCell("B3").value = "Total dos lançamentos desta aba";
    faixa(ws.getCell("B3"), medio);
    ws.getCell("I3").numFmt = moeda;
    ws.getCell("I3").font = { bold: true, color: { argb: verde }, size: 14 };
    cabecalho(ws, 5, ["Data do lançamento", "Competência", "Descrição", "Favorecido / origem", "Categoria DRE", "Grupo DRE", "Forma de pagamento", "Status", "Valor", "Observação"]);
    const itens = params.lancamentos.filter(l => l.tipo === tipo && l.arquivado_em === null);
    for (const l of itens) {
      const r = ws.addRow([new Date(l.data_lancamento + "T12:00:00Z"), l.competencia,
        l.descricao, l.favorecido, l.categoria_nome, GRUPO_DRE_LABELS[l.grupo_dre],
        FORMA_PAGAMENTO_LABELS[l.forma_pagamento], l.status === "pago" ? "Liquidado" : "Pendente",
        l.valor_centavos / 100, l.observacao ?? ""]);
      estiloLinha(ws, r.number, 10);
      r.getCell(1).numFmt = "dd/mm/yyyy";
      r.getCell(9).numFmt = moeda;
      for (const coluna of [3, 4, 5, 6, 10]) {
        r.getCell(coluna).alignment = { vertical: "middle", wrapText: true };
      }
      const linhasTexto = Math.max(1, Math.ceil(l.descricao.length / 30),
        Math.ceil(l.favorecido.length / 24), Math.ceil(l.categoria_nome.length / 32),
        Math.ceil((l.observacao ?? "").length / 43));
      r.height = Math.min(90, 21 * linhasTexto);
    }
    const limite = Math.max(10005, ws.rowCount + 100);
    formula(ws, "I3", `SUM(I6:I${limite})`, itens.reduce((s, l) => s + l.valor_centavos, 0) / 100);
    ws.autoFilter = { from: "A5", to: `J${Math.max(5, ws.rowCount)}` };
  }
  const entradas = params.lancamentos.filter(l => l.arquivado_em === null && l.competencia === params.competencia);
  const soma = (tipo: "receita" | "despesa", pago?: boolean) =>
    entradas.filter(l => l.tipo === tipo && (pago === undefined || (l.status === "pago") === pago))
      .reduce((s, l) => s + l.valor_centavos, 0) / 100;
  const fluxo = livro.addWorksheet("ENT X SAI");
  fluxo.columns = [12, 40, 23, 23].map(width => ({ width }));
  titulo(fluxo, "D", "Entradas e saídas", periodo, logo);
  fluxo.getCell("B5").value = "Movimentação";
  fluxo.getCell("C5").value = "Valor";
  faixa(fluxo.getCell("B5"), medio); faixa(fluxo.getCell("C5"), medio);
  const limite = Math.max(10005, params.lancamentos.length + 106);
  const linhasFluxo: [string, string, number][] = [
    ["Receitas da competência", `SUMIF(RECEITAS!B6:B${limite}, "${params.competencia}", RECEITAS!I6:I${limite})`, soma("receita")],
    ["Despesas da competência", `SUMIF(DESPESAS!B6:B${limite}, "${params.competencia}", DESPESAS!I6:I${limite})`, soma("despesa")],
    ["Saldo da competência", "C6-C7", soma("receita") - soma("despesa")],
    ["A receber", `SUMIFS(RECEITAS!I6:I${limite}, RECEITAS!B6:B${limite}, "${params.competencia}", RECEITAS!H6:H${limite}, "Pendente")`, soma("receita", false)],
    ["A pagar", `SUMIFS(DESPESAS!I6:I${limite}, DESPESAS!B6:B${limite}, "${params.competencia}", DESPESAS!H6:H${limite}, "Pendente")`, soma("despesa", false)],
    ["Receitas liquidadas", "C6-C9", soma("receita", true)],
    ["Despesas liquidadas", "C7-C10", soma("despesa", true)],
    ["Saldo liquidado", "C11-C12", soma("receita", true) - soma("despesa", true)],
  ];
  linhasFluxo.forEach(([nome, f, valor], i) => {
    const n = i + 6; estiloLinha(fluxo, n, 3); fluxo.getCell(`B${n}`).value = nome;
    formula(fluxo, `C${n}`, f, valor);
  });
  const dre = livro.addWorksheet("DRE", { views: [{ state: "frozen", ySplit: 5 }] });
  dre.columns = [12, 62, 22, 23, 43].map(width => ({ width }));
  titulo(dre, "E", "Demonstração do resultado", `${periodo} · Regime ${params.regime ?? "competencia"}`, logo);
  cabecalho(dre, 5, ["Código", "Descrição", "Valor", "Ajuste do sistema", "Grupo DRE"]);
  const nomes: Record<string, string> = {
    "01": "Receita operacional bruta", "02": "Impostos sobre receita", "03": "Deduções da receita",
    "04": "Receita operacional líquida", "05": "Custos operacionais", "06": "Margem de contribuição",
    "07": "Despesas operacionais", "08": "EBITDA", "09": "Depreciação e amortização",
    "10": "EBIT", "11": "Receitas financeiras", "12": "Despesas financeiras",
    "13": "Lucro antes de IR e CSLL", "14": "Tributos sobre o lucro", "15": "Resultado líquido",
  };
  const numero = (codigo: string) => Number(codigo) + 5;
  const valores: Record<string, number> = {};
  for (const codigo of Array.from({ length: 15 }, (_, i) => String(i + 1).padStart(2, "0"))) {
    const n = numero(codigo), grupo = grupos[codigo];
    estiloLinha(dre, n, 5);
    dre.getCell(`A${n}`).value = codigo;
    dre.getCell(`B${n}`).value = nomes[codigo];
    const linhaSistema = params.dre?.find(l => l.codigo === codigo);
    if (grupo) {
      const sinal = deducoes.has(codigo) ? -1 : 1;
      const ativos = params.lancamentos.filter(l => l.arquivado_em === null && l.grupo_dre === grupo &&
        (params.regime === "caixa" ? l.status === "pago" && l.data_lancamento.slice(0, 7) === params.competencia : l.competencia === params.competencia));
      const base = sinal * ativos.reduce((s, l) => s + l.valor_centavos, 0) / 100;
      const alvo = linhaSistema ? (linhaSistema.valoresPorMes[params.competencia] ?? 0) / 100 : base;
      const ajuste = Math.round((alvo - base) * 100) / 100;
      valores[codigo] = alvo;
      dre.getCell(`E${n}`).value = GRUPO_DRE_LABELS[grupo];
      dre.getCell(`D${n}`).value = ajuste;
      dre.getCell(`D${n}`).numFmt = moeda;
      const criterios = params.regime === "caixa"
        ? `, NOME!A6:A${limite}, ">="&DATE(${Number(params.competencia.slice(0, 4))},${Number(params.competencia.slice(5))},1), NOME!A6:A${limite}, "<"&EDATE(DATE(${Number(params.competencia.slice(0, 4))},${Number(params.competencia.slice(5))},1),1), NOME!H6:H${limite}, "Liquidado"`
        : `, NOME!B6:B${limite}, "${params.competencia}"`;
      const parcela = (aba: string) => `SUMIFS(${aba}!I6:I${limite}, ${aba}!F6:F${limite}, E${n}${criterios.replaceAll("NOME!", aba + "!")})`;
      formula(dre, `C${n}`, `${sinal < 0 ? "-" : ""}(${parcela("RECEITAS")}+${parcela("DESPESAS")})+D${n}`, alvo);
    } else {
      const dependencias: Record<string, string[]> = {
        "04": ["01","02","03"], "06": ["04","05"], "08": ["06","07"],
        "10": ["08","09"], "13": ["10","11","12"], "15": ["13","14"],
      };
      const valor = dependencias[codigo].reduce((s, c) => s + (valores[c] ?? 0), 0);
      valores[codigo] = valor;
      formula(dre, `C${n}`, formulasSubtotal[codigo](numero), valor);
      for (let i = 1; i <= 5; i++) faixa(dre.getCell(n, i), verde);
      dre.getCell(`C${n}`).numFmt = moeda;
    }
  }
  dre.mergeCells("B22:E22");
  dre.getCell("B22").value = "Ajustes preservam estimativas do sistema na data da exportação. Revise-os ao alterar os lançamentos.";
  dre.getCell("B22").font = { italic: true, color: { argb: verde } };
  const indicadores: [string, string, number][] = [
    ["Receitas", "'ENT X SAI'!C6", soma("receita")],
    ["Despesas", "'ENT X SAI'!C7", soma("despesa")],
    ["Saldo da competência", "'ENT X SAI'!C8", soma("receita") - soma("despesa")],
    ["Resultado DRE", "DRE!C20", valores["15"] ?? 0],
  ];
  indicadores.forEach(([nome, f, v], i) => {
    const n = i + 6; estiloLinha(resumo, n, 3); resumo.getCell(`B${n}`).value = nome;
    formula(resumo, `C${n}`, f, v);
  });
  return livro.xlsx.writeBuffer();
}
