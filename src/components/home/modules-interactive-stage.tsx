"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import { Crown } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ModuloStage {
  id: string;
  aba: string;
  fase: string;
  titulo: string;
  descricao: string;
  href: string;
  pontos: string[];
}

const MODULOS: ModuloStage[] = [
  {
    id: "financeiro",
    aba: "Planilhas & DRE",
    fase: "Fase 3",
    titulo: "Planilhas bonitas para mostrar direto ao cliente.",
    descricao:
      "Substitui o Excel bruto do dia a dia por demonstrativos claros, edição rápida na própria linha e DRE calculada sozinha.",
    href: "/financeiro",
    pontos: [
      "Edição direta na tabela com salvamento instantâneo",
      "DRE e gráficos atualizados sem redigitar fórmulas",
      "Importação guiada da planilha RXD antiga",
    ],
  },
  {
    id: "empresas",
    aba: "Empresas",
    fase: "Fase 2",
    titulo: "Cada empresa atendida com memória permanente.",
    descricao:
      "Proprietário, CNPJ/CPF validado, endereço, tipo de consultoria e linha do tempo completa em uma ficha única.",
    href: "/empresas",
    pontos: [
      "Busca instantânea por nome, documento ou sócio (Ctrl + K)",
      "Status ativa ou encerrada sem perder o passado",
      "Visão 360° ligando contratos, financeiro e RH",
    ],
  },
  {
    id: "contratos",
    aba: "Contratos",
    fase: "Fase 2",
    titulo: "Nenhum vencimento pega a consultoria de surpresa.",
    descricao:
      "Controle de vigências, valores exatos em centavos, PDFs anexados e radar visual de renovações.",
    href: "/contratos",
    pontos: [
      "Alertas visuais automáticos antes do fim da vigência",
      "Histórico encadeado de aditivos e renovações",
      "Anexos protegidos por permissão no Supabase Storage",
    ],
  },
  {
    id: "documentos",
    aba: "Recibos PDF",
    fase: "Fase 4",
    titulo: "Recibos e relatório final prontos em poucos cliques.",
    descricao:
      "Documentos em PDF com a identidade da Labor, pré-visualização imediata na tela e exportação limpa.",
    href: "/documentos",
    pontos: [
      "Pré-visualização do documento antes de baixar ou imprimir",
      "Numeração organizada por empresa e período",
      "Relatório executivo consolidado para reunião",
    ],
  },
  {
    id: "rh",
    aba: "RH & Ponto",
    fase: "Fase 5",
    titulo: "Colaboradores, ponto, 13º e férias sob controle.",
    descricao:
      "Folha por cliente atendido com calendário de frequência e simulador trabalhista aferido com contador.",
    href: "/rh",
    pontos: [
      "Cadastro de admissão, cargo e evolução salarial",
      "Registro diário de entrada, intervalo e saída",
      "Simulação transparente de férias e 13º salário",
    ],
  },
];

function StageArtifact({ id }: { id: string }) {
  if (id === "financeiro") {
    return (
      <div className="relative mx-auto w-full max-w-[480px] pt-3 pb-4">
        <div className="rounded-2xl bg-white p-5 text-[#13241B] shadow-float">
          <div className="flex items-center justify-between border-b border-[#E6E1D6] pb-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C6860]">
                Planilha · Modo Apresentação
              </p>
              <p className="font-display text-base font-extrabold">
                 Pousada e Fazenda
              </p>
            </div>
            <span className="rounded-full bg-[#EDF4EF] px-2.5 py-1 text-[11px] font-bold text-[#175438]">
              Novembro · Fechado
            </span>
          </div>

          <div className="mt-3 divide-y divide-[#EFEAE0] text-xs">
            {[
              { cat: "Entradas do mês", tipo: "Receita", val: "R$ 45.209,26", pos: true },
              { cat: "Saídas do mês", tipo: "Custos e despesas", val: "- R$ 29.067,12", pos: false },
              { cat: "Depreciação estimada", tipo: "10% do EBITDA", val: "- R$ 1.614,21", pos: false },
              { cat: "Sobras / Lucro do período", tipo: "ENT x SAI", val: "R$ 16.142,14", pos: true, bold: true },
            ].map((row) => (
              <div
                key={row.cat}
                className="flex items-center justify-between py-2.5"
              >
                <div>
                  <p className={row.bold ? "font-extrabold text-[#13241B]" : "font-medium"}>
                    {row.cat}
                  </p>
                  <p className="text-[10px] text-[#5C6860]">{row.tipo}</p>
                </div>
                <span
                  className={`tabular-nums ${
                    row.bold
                      ? "font-display text-sm font-extrabold text-[#175438]"
                      : row.pos
                        ? "font-semibold text-[#175438]"
                        : "text-[#5C6860]"
                  }`}
                >
                  {row.val}
                </span>
              </div>
            ))}
          </div>
        </div>

        <motion.div
          initial={{ scale: 0.9, opacity: 0, rotate: 4 }}
          animate={{ scale: 1, opacity: 1, rotate: 2.5 }}
          transition={{ delay: 0.15, duration: 0.35 }}
          className="absolute -right-2 -bottom-1 rounded-xl bg-[#E7CE92] px-3.5 py-2 text-[11px] font-extrabold text-[#13261B] shadow-float"
        >
          Sem fórmulas quebradas
        </motion.div>
      </div>
    );
  }

  if (id === "empresas") {
    return (
      <div className="relative mx-auto w-full max-w-[470px] pt-3 pb-4">
        <div className="rounded-2xl bg-white p-5 text-[#13241B] shadow-float">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#175438]">
                Ficha da Empresa
              </span>
              <h4 className="font-display mt-0.5 text-lg font-extrabold">
                Empresa 2 — Pousada e Fazenda
              </h4>
              <p className="text-xs text-[#5C6860]">
                CNPJ/CPF 529.982.247-25 · Responsáveis: César e Júnior
              </p>
            </div>
            <span className="rounded-full bg-[#175438] px-2.5 py-1 text-[10px] font-bold text-white">
              Ativa
            </span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-[#FAF8F4] p-3">
              <p className="text-[10px] text-[#5C6860]">Consultoria</p>
              <p className="mt-0.5 text-xs font-bold">Financeira & DRE</p>
            </div>
            <div className="rounded-xl bg-[#FAF8F4] p-3">
              <p className="text-[10px] text-[#5C6860]">Contratos</p>
              <p className="mt-0.5 text-xs font-bold tabular-nums">2 contas</p>
            </div>
            <div className="rounded-xl bg-[#FAF8F4] p-3">
              <p className="text-[10px] text-[#5C6860]">Equipe</p>
              <p className="mt-0.5 text-xs font-bold tabular-nums">1 colab.</p>
            </div>
          </div>
        </div>

        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.14 }}
          className="mt-3 ml-6 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs text-white/90 backdrop-blur-md"
        >
          Linha do tempo: Renovação anual registrada · Auditoria gravada
        </motion.div>
      </div>
    );
  }

  if (id === "contratos") {
    return (
      <div className="relative mx-auto w-full max-w-[470px] space-y-3 pt-3 pb-4">
        {[
          { cliente: "Empresa 2 — Pousada e Fazenda", prazo: "Vence em 31/12/2026", pct: 96, alerta: true },
          { cliente: "Empresa 1 — Hortifruti e Mercearia", prazo: "Vence em 31/12/2026", pct: 96, alerta: true },
        ].map((c, i) => (
          <motion.div
            key={c.cliente}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08, duration: 0.35 }}
            className="rounded-2xl bg-white p-4 text-[#13241B] shadow-float"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold">{c.cliente}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  c.alerta
                    ? "bg-[#E7CE92] text-[#13261B]"
                    : "bg-[#EDF4EF] text-[#175438]"
                }`}
              >
                {c.prazo}
              </span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFEAE0]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${c.pct}%` }}
                transition={{ delay: 0.15 + i * 0.08, duration: 0.55 }}
                className={`h-full rounded-full ${
                  c.alerta ? "bg-[#C8862B]" : "bg-[#175438]"
                }`}
              />
            </div>
          </motion.div>
        ))}
      </div>
    );
  }

  if (id === "documentos") {
    return (
      <div className="relative mx-auto flex w-full max-w-[440px] justify-center py-2">
        <motion.div
          initial={{ rotate: -4, y: 14, opacity: 0 }}
          animate={{ rotate: -2, y: 0, opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-[340px] rounded-2xl bg-white p-6 text-[#13241B] shadow-float"
        >
          <div className="flex items-center justify-between border-b border-[#E6E1D6] pb-3">
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-[#C8A968]" />
              <span className="font-display text-xs font-extrabold tracking-[0.14em]">
                LABOR
              </span>
            </div>
            <span className="text-[10px] font-semibold text-[#5C6860] tabular-nums">
              RECIBO Nº 0101
            </span>
          </div>

          <div className="mt-4 space-y-2 text-xs">
            <p className="text-[11px] text-[#5C6860]">Valor recebido</p>
            <p className="font-display text-2xl font-extrabold text-[#175438] tabular-nums">
              R$ 550,00
            </p>
            <p className="pt-1 text-[11px] leading-relaxed text-[#5C6860]">
              Pagamento de funcionário — Maria das Dores, competência Dezembro/2026.
            </p>
          </div>

          <div className="mt-5 border-t border-dashed border-[#DAD4C8] pt-3 text-[10px] font-semibold text-[#5C6860]">
            PDF assinado visualmente · Pronto para envio
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto w-full max-w-[470px] pt-3 pb-4">
      <div className="rounded-2xl bg-white p-5 text-[#13241B] shadow-float">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C6860]">
              Simulador Trabalhista & Ponto
            </p>
            <p className="font-display text-base font-extrabold">
              Resumo de Dezembro · 1 Colaboradora
            </p>
          </div>
          <span className="rounded-full bg-[#EDF4EF] px-2.5 py-1 text-[10px] font-bold text-[#175438]">
            Ponto em dia
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#FAF8F4] p-3.5">
            <p className="text-[11px] text-[#5C6860]">Provisão mensal 13º</p>
            <p className="font-display mt-1 text-lg font-extrabold text-[#13241B] tabular-nums">
              R$ 45,83
            </p>
          </div>
          <div className="rounded-xl bg-[#F6EEDC] p-3.5">
            <p className="text-[11px] text-[#4C3B1A]">Férias + 1/3 Constitucional</p>
            <p className="font-display mt-1 text-lg font-extrabold text-[#13241B] tabular-nums">
              R$ 61,11
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ModulesInteractiveStage() {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % MODULOS.length);
    }, 5600);
    return () => window.clearInterval(timer);
  }, [paused]);

  const atual = MODULOS[activeIndex] ?? MODULOS[0];

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-[2.25rem] bg-[#0F2E20] px-6 py-10 text-white shadow-float sm:px-10 sm:py-14 lg:px-14"
    >
      {/* Marca d'água tipográfica gigante ao fundo (inspirada no Toggl) */}
      <span
        aria-hidden="true"
        className="font-display pointer-events-none absolute -top-10 right-6 text-[170px] leading-none font-extrabold tracking-[-0.06em] text-white/[0.03] select-none sm:text-[230px]"
      >
        LABOR
      </span>

      <div className="relative z-10 space-y-8">
        {/* Cabeçalho com escala dramática em dois tons */}
        <div className="max-w-2xl space-y-2">
          <h3 className="font-display display-tight text-3xl font-extrabold text-white sm:text-5xl">
            Cinco frentes integradas.
            <span className="block text-[#E7CE92]">Zero planilhas soltas.</span>
          </h3>
        </div>

        {/* Barra de pílulas deslizante (layoutId) */}
        <div
          role="tablist"
          aria-label="Módulos da Labor Consultoria"
          className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full bg-white/[0.08] p-1.5 backdrop-blur-md"
        >
          {MODULOS.map((m, idx) => {
            const ativo = idx === activeIndex;
            return (
              <button
                key={m.id}
                role="tab"
                type="button"
                aria-selected={ativo}
                onClick={() => {
                  setActiveIndex(idx);
                  setPaused(true);
                }}
                className={`relative cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition-colors sm:text-[13px] ${
                  ativo ? "text-[#12261B]" : "text-white/75 hover:text-white"
                }`}
              >
                {ativo && (
                  <motion.span
                    layoutId="modules-stage-active-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#E7CE92]"
                  />
                )}
                <span className="relative z-10">{m.aba}</span>
              </button>
            );
          })}
        </div>

        {/* Palco animado assimétrico */}
        <AnimatePresence mode="wait">
          <motion.div
            key={atual.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="grid items-center gap-8 pt-2 lg:grid-cols-12 lg:gap-10"
          >
            <div className="space-y-5 lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#E7CE92]">
                {atual.fase} · {atual.aba}
              </p>
              <h4 className="font-display text-2xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-3xl">
                {atual.titulo}
              </h4>
              <p className="text-sm leading-relaxed text-white/75">
                {atual.descricao}
              </p>

              <ul className="space-y-2.5 pt-1 text-xs text-white/85 sm:text-[13px]">
                {atual.pontos.map((ponto) => (
                  <li key={ponto} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#E7CE92]" />
                    <span>{ponto}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <Button asChild variant="gold" size="default">
                  <Link href={atual.href}>
                    Explorar {atual.aba}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <StageArtifact id={atual.id} />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
