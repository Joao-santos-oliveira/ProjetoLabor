import type { LancamentoComRelacoes } from "@/types/database";
import { FORMA_PAGAMENTO_LABELS, formatarCompetenciaExtenso, type DreLinha } from "@/lib/financeiro";
import { readFile } from "node:fs/promises";
import path from "node:path";

export async function criarArquivoFinanceiro(params: {
  empresa: string;
  competencia: string;
  lancamentos: LancamentoComRelacoes[];
  dre?: DreLinha[];
}) {
  const { Workbook } = await import("exceljs");
  const workbook = new Workbook();
  workbook.creator = "Labor Consultoria";
  workbook.calcProperties.fullCalcOnLoad = true;
  const logo = await readFile(path.join(process.cwd(), "public", "brand", "logo-original.png"));
  const logoId = workbook.addImage({ base64: "data:image/png;base64," + logo.toString("base64"), extension: "png" });
  const folha = workbook.addWorksheet("Financeiro", {
    views: [{ state: "frozen", ySplit: 4 }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  folha.columns = [16, 13, 38, 28, 36, 24, 16, 20].map((width) => ({ width }));
  folha.mergeCells("B1:H1");
  folha.getCell("B1").value = params.empresa;
  folha.getCell("B1").font = { bold: true, size: 18, color: { argb: "FFFFFFFF" } };
  folha.getCell("B1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF174C3C" } };
  folha.getRow(1).height = 36;
  folha.addImage(logoId, { tl: { col: 0.15, row: 0.05 }, ext: { width: 60, height: 42 } });
  folha.mergeCells("A2:H2");
  folha.getCell("A2").value = `Movimentação financeira · ${formatarCompetenciaExtenso(params.competencia)}`;
  folha.getCell("A2").font = { italic: true, color: { argb: "FF174C3C" } };
  const cabecalho = folha.getRow(4);
  cabecalho.values = ["Data", "Tipo", "Descrição", "Favorecido / origem", "Categoria DRE", "Forma de pagamento", "Status", "Valor"];
  cabecalho.height = 24;
  cabecalho.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF28735B" } };
  });
  const moeda = '"R$" #,##0.00;[Red]-"R$" #,##0.00';
  for (const l of params.lancamentos) {
    const linha = folha.addRow([
      new Date(`${l.data_lancamento}T12:00:00Z`), l.tipo === "receita" ? "Receita" : "Despesa",
      l.descricao, l.favorecido, l.categoria_nome, FORMA_PAGAMENTO_LABELS[l.forma_pagamento],
      l.status === "pago" ? "Liquidado" : "Pendente", l.valor_centavos / 100,
    ]);
    linha.getCell(1).numFmt = "dd/mm/yyyy";
    linha.getCell(8).numFmt = moeda;
    if (linha.number % 2 === 0) linha.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0F6F2" } };
    });
  }
  const ultima = folha.rowCount;
  folha.autoFilter = { from: "A4", to: `H${Math.max(4, ultima)}` };
  const totais = [
    ["Total de receitas", `SUMIF(B5:B${Math.max(5, ultima)},"Receita",H5:H${Math.max(5, ultima)})`],
    ["Total de despesas", `SUMIF(B5:B${Math.max(5, ultima)},"Despesa",H5:H${Math.max(5, ultima)})`],
  ];
  for (const [titulo, formula] of totais) {
    const linha = folha.addRow([titulo, null, null, null, null, null, null,
      { formula: ultima < 5 ? "0" : formula }]);
    folha.mergeCells(`A${linha.number}:G${linha.number}`);
    linha.font = { bold: true, color: { argb: "FF174C3C" } };
    linha.getCell(8).numFmt = moeda;
  }
  const saldo = folha.addRow(["Saldo", null, null, null, null, null, null,
    { formula: `H${ultima + 1}-H${ultima + 2}` }]);
  folha.mergeCells(`A${saldo.number}:G${saldo.number}`);
  saldo.font = { bold: true, color: { argb: "FFFFFFFF" } };
  saldo.eachCell((cell) => { cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF174C3C" } }; });
  saldo.getCell(8).numFmt = moeda;
  const linhasTotais: Record<string, number> = {};
  for (const tipo of ["receita", "despesa"] as const) {
    const aba = workbook.addWorksheet(tipo === "receita" ? "RECEITAS" : "DESPESAS", {
      views: [{ state: "frozen", ySplit: 3 }],
      pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1 },
    });
    aba.columns = [18, 18, 38, 28, 32, 24, 18, 20].map((width) => ({ width }));
    aba.mergeCells("B1:H1");
    aba.getCell("B1").value = tipo === "receita" ? "RECEITAS" : "DESPESAS";
    aba.getCell("B1").font = { bold: true, size: 18, color: { argb: "FFFFFFFF" } };
    aba.getCell("B1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF174C3C" } };
    aba.getRow(1).height = 36;
    aba.addImage(logoId, { tl: { col: 0.15, row: 0.05 }, ext: { width: 60, height: 42 } });
    aba.getCell("A2").value = formatarCompetenciaExtenso(params.competencia);
    const cab = aba.getRow(3);
    cab.values = ["Competência", "Pagamento", "Descrição", "Favorecido / origem", "Categoria DRE", "Forma de pagamento", "Status", "Valor"];
    cab.eachCell((c) => {
      c.font = { bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF28735B" } };
    });
    for (const l of params.lancamentos.filter((item) => item.tipo === tipo)) {
      const r = aba.addRow([l.competencia, new Date(l.data_lancamento + "T12:00:00Z"), l.descricao,
        l.favorecido, l.categoria_nome, FORMA_PAGAMENTO_LABELS[l.forma_pagamento],
        l.status === "pago" ? "Liquidado" : "Pendente", l.valor_centavos / 100]);
      r.getCell(2).numFmt = "dd/mm/yyyy";
      r.getCell(8).numFmt = moeda;
      if (r.number % 2 === 0) r.eachCell((c) => {
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0F6F2" } };
      });
    }
    const fim = aba.rowCount;
    aba.autoFilter = { from: "A3", to: "H" + fim };
    const total = aba.addRow(["TOTAL", null, null, null, null, null, null,
      { formula: fim > 3 ? "SUM(H4:H" + fim + ")" : "0" }]);
    linhasTotais[tipo] = total.number;
    total.font = { bold: true, color: { argb: "FF174C3C" } };
    total.getCell(8).numFmt = moeda;
  }
  const resumo = workbook.addWorksheet("ENT X SAI");
  resumo.columns = [{ width: 36 }, { width: 22 }];
  resumo.addRow(["Fluxo de caixa", params.competencia]).font = { bold: true, size: 15, color: { argb: "FF174C3C" } };
  resumo.addRow(["Receitas", { formula: "RECEITAS!H" + linhasTotais.receita }]);
  resumo.addRow(["Despesas", { formula: "DESPESAS!H" + linhasTotais.despesa }]);
  resumo.addRow(["Saldo", { formula: "B2-B3" }]).font = { bold: true };
  for (let i = 2; i <= 4; i++) resumo.getCell("B" + i).numFmt = moeda;
  const dre = workbook.addWorksheet("DRE");
  dre.columns = [{ width: 55 }, { width: 22 }];
  dre.addRow(["DRE", params.competencia]).font = { bold: true, size: 15, color: { argb: "FF174C3C" } };
  for (const linha of params.dre ?? []) {
    const r = dre.addRow([linha.titulo, (linha.valoresPorMes[params.competencia] ?? 0) / 100]);
    r.getCell(2).numFmt = moeda;
    if (linha.tipo === "subtotal" || linha.tipo === "resultado") r.font = { bold: true, color: { argb: "FF174C3C" } };
  }
  return workbook.xlsx.writeBuffer();
}
