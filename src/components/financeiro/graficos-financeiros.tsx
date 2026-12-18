"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { formatarMoeda } from "@/lib/money";
import { FORMA_PAGAMENTO_LABELS } from "@/lib/financeiro";
import { baixarGraficoPng } from "@/lib/baixar-grafico";
import { toast } from "sonner";
import type { LancamentoComRelacoes } from "@/types/database";

interface SerieMes { mes: string; rotulo: string; receitas: number; despesas: number; resultado: number }
const CORES = ["#27845e", "#d1a650", "#4d83b4", "#9869b4", "#d47754", "#569c9a", "#82944d"];
type TipoGrafico = "barras" | "linha" | "pizza" | "ranking";

export function GraficosFinanceiros({ serie, competencia, lancamentos, onMes, empresa }: {
  serie: SerieMes[]; competencia: string; lancamentos: LancamentoComRelacoes[]; onMes: (mes: string) => void; empresa: string;
}) {
  const svgRef = React.useRef<SVGSVGElement>(null);
  const [baixando, setBaixando] = React.useState(false);
  const [tipo, setTipo] = React.useState<TipoGrafico>("barras");
  const [grupo, setGrupo] = React.useState<"despesas" | "receitas" | "pagamentos">("despesas");
  const itens = React.useMemo(() => {
    const mapa = new Map<string, number>();
    for (const l of lancamentos) {
      if (l.competencia !== competencia || (grupo === "despesas" && l.tipo !== "despesa") ||
        (grupo !== "despesas" && l.tipo !== "receita")) continue;
      const nome = grupo === "pagamentos" ? FORMA_PAGAMENTO_LABELS[l.forma_pagamento] : l.categoria_nome;
      mapa.set(nome, (mapa.get(nome) ?? 0) + l.valor_centavos);
    }
    return Array.from(mapa, ([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor);
  }, [lancamentos, competencia, grupo]);
  const total = itens.reduce((s, i) => s + i.valor, 0);
  const brutoMax = Math.max(1, ...serie.flatMap((s) => [s.receitas, s.despesas, s.resultado]));
  const brutoMin = Math.min(0, ...serie.map((s) => s.resultado));
  const passoBruto = (brutoMax - brutoMin) / 4;
  const potencia = 10 ** Math.floor(Math.log10(passoBruto));
  const passoEixo = ([1, 2, 5, 10].find((n) => n * potencia >= passoBruto) ?? 10) * potencia;
  const max = Math.ceil(brutoMax / passoEixo) * passoEixo;
  const min = Math.floor(brutoMin / passoEixo) * passoEixo;
  const amplitude = max - min;
  const y = (v: number) => 180 - ((v - min) / amplitude) * 156;
  const passo = 520 / Math.max(1, serie.length);
  const x = (i: number) => 85 + passo * (i + 0.5);
  const atual = serie.find((s) => s.mes === competencia);
  async function baixar() {
    setBaixando(true);
    try {
      const titulo = tipo === "barras" || tipo === "linha" ? "Evolução financeira"
        : grupo === "despesas" ? "Despesas por categoria"
        : grupo === "receitas" ? "Receitas por categoria" : "Receitas por forma de pagamento";
      await baixarGraficoPng({ svg: svgRef.current, titulo, periodo: competencia, empresa, tipo, itens, cores: CORES, formatarValor: formatarMoeda });
    } catch { toast.error("Não foi possível baixar o gráfico."); }
    finally { setBaixando(false); }
  }

  return <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="font-display text-xl font-bold">Análise financeira</h2>
        <p className="text-sm text-muted-foreground">Explore a evolução e a distribuição dos lançamentos.</p></div>
      <div className="flex flex-wrap gap-1" aria-label="Tipo de gráfico">
        {([ ["barras", "Barras"], ["linha", "Linhas"], ["pizza", "Pizza"], ["ranking", "Ranking"] ] as const).map(([id, nome]) =>
          <Button key={id} size="sm" variant={tipo === id ? "default" : "outline"} aria-pressed={tipo === id} onClick={() => setTipo(id)}>{nome}</Button>)}
      </div>
      <Button size="sm" variant="outline" onClick={baixar} disabled={baixando || ((tipo === "pizza" || tipo === "ranking") ? total === 0 : serie.length === 0)}>
        {baixando ? "Preparando PNG..." : "Baixar gráfico PNG"}
      </Button>
    </div>
    {atual && <div className="grid gap-3 sm:grid-cols-3">
      {([["Receitas", atual.receitas], ["Despesas", atual.despesas], ["Resultado DRE", atual.resultado]] as const).map(([nome, valor]) =>
        <div key={nome} className="rounded-xl bg-muted/40 px-4 py-3">
          <p className="text-xs text-muted-foreground">{nome} · {atual.rotulo}</p>
          <p className="font-display text-xl font-bold tabular-nums">{formatarMoeda(valor)}</p>
        </div>)}
    </div>}
    {(tipo === "pizza" || tipo === "ranking") && <label className="flex flex-wrap items-center gap-2 text-sm">Distribuição do mês
      <select value={grupo} onChange={(e) => setGrupo(e.target.value as typeof grupo)} className="rounded-lg border border-input bg-card px-3 py-2">
        <option value="despesas">Despesas por categoria</option><option value="receitas">Receitas por categoria</option>
        <option value="pagamentos">Receitas por forma de pagamento</option>
      </select></label>}
    {(tipo === "barras" || tipo === "linha") ? <>
      <div className="mx-auto w-full max-w-[560px] overflow-x-auto">
        <svg ref={svgRef} viewBox="0 0 640 215" className="min-w-[360px] w-full" role="img" aria-label="Evolução mensal de receitas, despesas e resultado">
          {Array.from({ length: Math.round(amplitude / passoEixo) + 1 }, (_, i) => max - i * passoEixo).map((v) => <g key={v}>
            <line x1="85" x2="605" y1={y(v)} y2={y(v)} stroke="currentColor" opacity=".13" />
            <text x="78" y={y(v) + 4} textAnchor="end" fontSize="10" fill="currentColor">
              {new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(v / 100)}
            </text>
          </g>)}
          <line x1="85" x2="605" y1={y(0)} y2={y(0)} stroke="currentColor" opacity=".4" />
          {tipo === "linha" && ([ ["receitas", CORES[0]], ["despesas", CORES[1]], ["resultado", CORES[2]] ] as const).map(([campo, cor]) =>
            <g key={campo}><polyline fill="none" stroke={cor} strokeWidth="3" points={serie.map((s, i) => `${x(i)},${y(s[campo])}`).join(" ")} />
              {serie.map((s, i) => <circle key={s.mes} cx={x(i)} cy={y(s[campo])} r="4" fill={cor}><title>{s.rotulo} · {formatarMoeda(s[campo])}</title></circle>)}
            </g>)}
          {serie.map((s, i) => <g key={s.mes}>
            {tipo === "barras" && ([ [s.receitas, CORES[0]], [s.despesas, CORES[1]] ] as const).map(([v, cor], j) => {
              const largura = Math.min(65, passo / 3);
              return <rect key={cor} x={x(i) + (j - 1) * largura} y={y(v)} width={largura - 2} height={Math.max(0, y(0) - y(v))} rx="3" fill={cor}><title>{s.rotulo} · {formatarMoeda(v)}</title></rect>;
            })}
            <text x={x(i)} y="202" textAnchor="middle" fontSize={serie.length > 12 ? 8 : 11} fill="currentColor">{s.rotulo}</text>
          </g>)}
        </svg>
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        {[["Receitas", CORES[0]], ["Despesas", CORES[1]], ...(tipo === "linha" ? [["Resultado DRE", CORES[2]]] : [])].map(([nome, cor]) =>
          <span key={nome} className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm" style={{ background: cor }} />{nome}</span>)}
      </div>
      <div className="flex flex-wrap gap-2">{serie.map((s) => <Button key={s.mes} size="sm" variant={s.mes === competencia ? "default" : "outline"} onClick={() => onMes(s.mes)}>{s.rotulo}</Button>)}</div>
    </> : total === 0 ? <p className="py-8 text-sm text-muted-foreground">Sem lançamentos para esta distribuição no mês selecionado.</p> :
      tipo === "pizza" ? <div className="grid items-center gap-6 md:grid-cols-2">
        <svg ref={svgRef} viewBox="0 0 220 220" className="mx-auto w-full max-w-56" role="img" aria-label="Distribuição em pizza">
          {itens.map((item, i) => {
            const parte = item.valor / total * 100;
            const inicio = itens.slice(0, i).reduce((s, anterior) => s + anterior.valor, 0) / total * 100;
            return <circle key={item.nome} cx="110" cy="110" r="78" fill="none" stroke={CORES[i % CORES.length]} strokeWidth="42"
              pathLength="100" strokeDasharray={`${parte} ${100 - parte}`} strokeDashoffset={-inicio} transform="rotate(-90 110 110)">
              <title>{item.nome}: {formatarMoeda(item.valor)}</title></circle>;
          })}
          <text x="110" y="106" textAnchor="middle" fill="currentColor" fontSize="12">Total</text>
          <text x="110" y="123" textAnchor="middle" fill="currentColor" fontSize="11">{formatarMoeda(total)}</text>
        </svg>
        <div className="space-y-2">{itens.map((item, i) => <div key={item.nome} className="flex items-center gap-2 text-sm">
          <i className="h-3 w-3 shrink-0 rounded-sm" style={{ background: CORES[i % CORES.length] }} />
          <span className="flex-1">{item.nome}</span><span className="tabular-nums">{(item.valor / total * 100).toFixed(1)}%</span>
        </div>)}</div>
      </div> : <div className="space-y-3">{itens.map((item, i) => <div key={item.nome}>
        <div className="mb-1 flex justify-between gap-2 text-sm"><span>{item.nome}</span><span className="tabular-nums">{formatarMoeda(item.valor)}</span></div>
        <div className="h-3 rounded-full bg-muted"><div className="h-3 rounded-full" style={{ width: `${item.valor / itens[0].valor * 100}%`, background: CORES[i % CORES.length] }} /></div>
      </div>)}</div>}
  </section>;
}
