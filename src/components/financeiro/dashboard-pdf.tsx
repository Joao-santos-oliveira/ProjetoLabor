"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { LaborLogo } from "@/components/brand/labor-logo";
import { formatarMoeda } from "@/lib/money";
import { FORMA_PAGAMENTO_LABELS, formatarCompetenciaExtenso, type DreLinha } from "@/lib/financeiro";
import type { LancamentoComRelacoes } from "@/types/database";

export function DashboardPdf({ empresa, mes, lancamentos, dre, serie }: {
  empresa: string; mes: string; lancamentos: LancamentoComRelacoes[]; dre: DreLinha[];
  serie: { rotulo: string; receitas: number; despesas: number; resultado: number }[];
}) {
  const [imprimir, setImprimir] = React.useState(false);
  const receitas = lancamentos.filter((l) => l.tipo === "receita").reduce((s, l) => s + l.valor_centavos, 0);
  const despesas = lancamentos.filter((l) => l.tipo === "despesa").reduce((s, l) => s + l.valor_centavos, 0);
  const categorias = new Map<string, number>();
  const pagamentos = new Map<string, number>();
  const pendentes = lancamentos.filter((l) => l.status === "pendente");
  const receber = pendentes.filter((l) => l.tipo === "receita").reduce((s, l) => s + l.valor_centavos, 0);
  const pagar = pendentes.filter((l) => l.tipo === "despesa").reduce((s, l) => s + l.valor_centavos, 0);
  for (const l of lancamentos.filter((l) => l.tipo === "receita")) {
    const forma = FORMA_PAGAMENTO_LABELS[l.forma_pagamento];
    pagamentos.set(forma, (pagamentos.get(forma) ?? 0) + l.valor_centavos);
  }
  const historico = serie.slice(-6);
  const escala = Math.max(1, ...historico.flatMap((s) => [s.receitas, s.despesas]));
  for (const l of lancamentos.filter((l) => l.tipo === "despesa")) {
    categorias.set(l.categoria_nome, (categorias.get(l.categoria_nome) ?? 0) + l.valor_centavos);
  }
  React.useEffect(() => {
    if (!imprimir) return;
    const finalizar = () => setImprimir(false);
    window.addEventListener("afterprint", finalizar);
    window.print();
    return () => window.removeEventListener("afterprint", finalizar);
  }, [imprimir]);
  return <>
    <Button variant="outline" onClick={() => setImprimir(true)}>Dashboard PDF</Button>
    {imprimir && createPortal(<div id="financeiro-impressao">
      <header><LaborLogo variant="horizontal" /><h1>{empresa}</h1><h2>Dashboard financeiro · {formatarCompetenciaExtenso(mes)}</h2>
        <p>Relatório gerencial · {lancamentos.length} lançamentos no período</p></header>
      <div className="pdf-indicadores">
        {[["Receitas", receitas], ["Despesas", despesas], ["Saldo", receitas - despesas],
          ["Resultado DRE", dre.find((l) => l.codigo === "15")?.valoresPorMes[mes] ?? 0]].map(([nome, valor]) =>
          <section key={nome}><small>{nome}</small><strong>{formatarMoeda(Number(valor))}</strong></section>)}
      </div>
      <h2>Valores pendentes</h2>
      <div className="pdf-indicadores">
        <section><small>A receber</small><strong>{formatarMoeda(receber)}</strong></section>
        <section><small>A pagar</small><strong>{formatarMoeda(pagar)}</strong></section>
        <section><small>Liquidado em receitas</small><strong>{formatarMoeda(receitas - receber)}</strong></section>
        <section><small>Liquidado em despesas</small><strong>{formatarMoeda(despesas - pagar)}</strong></section>
      </div>
      <h2>Evolução dos últimos períodos disponíveis</h2>
      <p>Verde · receitas &nbsp; Dourado · despesas</p>
      {historico.map((s) => <div key={s.rotulo} className="pdf-historico">
        <b>{s.rotulo}</b><div>
          <div className="pdf-barra"><i style={{ width: (s.receitas / escala * 75) + "%", background: "#27845e" }} />{formatarMoeda(s.receitas)}</div>
          <div className="pdf-barra"><i style={{ width: (s.despesas / escala * 75) + "%", background: "#bd9140" }} />{formatarMoeda(s.despesas)}</div>
        </div>
      </div>)}
      <h2>Receitas e despesas</h2>
      {[["Receitas", receitas, "#27845e"], ["Despesas", despesas, "#bd9140"]].map(([nome, valor, cor]) =>
        <div key={nome} className="pdf-barra"><span>{nome}</span><div style={{ width: (Number(valor) / Math.max(1, receitas, despesas) * 65) + "%", background: String(cor) }} />{formatarMoeda(Number(valor))}</div>)}
      <h2>Despesas por categoria</h2>
      {Array.from(categorias).sort((a,b) => b[1]-a[1]).map(([nome, valor]) =>
        <div key={nome} className="pdf-categoria"><span>{nome}</span><b>{formatarMoeda(valor)}</b>
          <div style={{ width: (valor / Math.max(1, despesas) * 100) + "%" }} /></div>)}
      <h2>Receitas por forma de pagamento</h2>
      {Array.from(pagamentos).sort((a,b) => b[1]-a[1]).map(([nome, valor]) =>
        <div key={nome} className="pdf-categoria"><span>{nome}</span><b>{formatarMoeda(valor)}</b>
          <div style={{ width: (valor / Math.max(1, receitas) * 100) + "%" }} /></div>)}
      <h2>DRE do período</h2>
      <table><tbody>{dre.map((l) => <tr key={l.codigo}><td>{l.titulo}</td><td>{formatarMoeda(l.valoresPorMes[mes] ?? 0)}</td></tr>)}</tbody></table>
      <h2 className="pdf-quebra">Planilha de lançamentos</h2>
      <table><thead><tr><th>Data</th><th>Tipo</th><th>Descrição</th><th>Categoria</th><th>Forma</th><th>Status</th><th>Valor</th></tr></thead>
        <tbody>{lancamentos.map((l) => <tr key={l.id}><td>{l.data_lancamento.split("-").reverse().join("/")}</td>
          <td>{l.tipo}</td><td>{l.descricao}</td><td>{l.categoria_nome}</td><td>{FORMA_PAGAMENTO_LABELS[l.forma_pagamento]}</td><td>{l.status === "pago" ? "Liquidado" : "Pendente"}</td><td>{formatarMoeda(l.valor_centavos)}</td></tr>)}</tbody></table>
    </div>, document.body)}
  </>;
}
