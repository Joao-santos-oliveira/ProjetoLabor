import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  AnimatedMetricsStrip,
  type MetricItem,
} from "@/components/home/animated-metrics-strip";
import { HeroVisualStage } from "@/components/home/hero-visual-stage";
import { ModulesInteractiveStage } from "@/components/home/modules-interactive-stage";
import { Button } from "@/components/ui/button";
import { obterResumoDashboardFase2 } from "@/lib/data/empresas";
import { obterResultadoConsolidadoDre } from "@/lib/data/financeiro";
import { formatarCompetenciaCurta } from "@/lib/financeiro";
import { formatarMoeda } from "@/lib/money";
import { PAPEL_LABELS } from "@/lib/permissions";
import { getCurrentSessionProfile } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [{ perfil, supabaseConfigured }, resumo, dreConsolidada] =
    await Promise.all([
      getCurrentSessionProfile(),
      obterResumoDashboardFase2(),
      obterResultadoConsolidadoDre(),
    ]);

  const primeiroNome = perfil?.nome.split(/\s+/)[0] || "Equipe";

  const dataFormatada = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  const metricas: MetricItem[] = [
    {
      label: "Empresas ativas",
      valor: String(resumo.empresasAtivas).padStart(2, "0"),
      nota: "Cadastro central em operação",
    },
    {
      label: "Contratos em radar",
      valor: String(resumo.contratosEmRadar).padStart(2, "0"),
      nota: "Vencendo em até 30 dias",
      destaque: true,
    },
    {
      label: "Carteira contratual",
      valor: formatarMoeda(resumo.valorContratosAtivosCentavos),
      nota: "Soma dos contratos ativos",
    },
    {
      label: `Resultado DRE (${formatarCompetenciaCurta(dreConsolidada.competenciaReferencia)})`,
      valor: formatarMoeda(dreConsolidada.lucroLiquidoMesAtualCentavos),
      nota: `ROB: ${formatarMoeda(dreConsolidada.receitaBrutaMesAtualCentavos)}`,
    },
  ];

  const etapasImplantacao = [
    {
      num: "01",
      titulo: supabaseConfigured
        ? "Supabase conectado"
        : "Ligar projeto Supabase",
      texto: supabaseConfigured
        ? "Banco PostgreSQL, sessões, auditoria e políticas RLS ativos neste ambiente."
        : "Rode as 5 migrations SQL seguindo docs/GUIA_SUPABASE.md para gravar dados reais em produção.",
      acao: "Ver configurações",
      href: "/configuracoes",
    },
    {
      num: "02",
      titulo: "Apresentar Planilha & DRE",
      texto:
        "Abra o módulo Financeiro no Modo Cliente para revisar Entradas x Saídas, saldos bancários e DRE de 15 linhas.",
      acao: "Abrir Financeiro",
      href: "/financeiro",
    },
    {
      num: "03",
      titulo: "Emitir Relatório Final A4",
      texto:
        "Gere recibos numerados e o Relatório Executivo de fechamento mensal pronto para PDF ou exportação Excel.",
      acao: "Ir para Documentos",
      href: "/documentos?aba=relatorio",
    },
  ];

  return (
    <div className="space-y-20 pt-2 pb-10 sm:space-y-24">
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-7 lg:col-span-7">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
            {dataFormatada}
            {perfil ? ` · ${PAPEL_LABELS[perfil.papel]}` : ""}
          </p>

          <h1 className="font-display display-tight text-[2.6rem] font-extrabold text-foreground sm:text-[3.5rem] lg:text-[4.15rem]">
            Olá, {primeiroNome}.
            <span className="mt-1 block text-primary">
              Clareza em cada empresa.
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Contratos, demonstrativos financeiros prontos para apresentar ao
            cliente, recibos em PDF e RH reunidos em um só lugar — com histórico
            permanente e zero planilhas soltas.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Button asChild size="lg">
              <Link href="/financeiro">
                Abrir Planilhas & DRE
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>

            <Link
              href="/empresas"
              className="group inline-flex items-center gap-2 px-2 py-2 text-sm font-bold text-foreground transition-colors hover:text-primary"
            >
              <span>Empresas atendidas</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <HeroVisualStage />
        </div>
      </section>

      <AnimatedMetricsStrip items={metricas} />

      <ModulesInteractiveStage />

      <section className="space-y-10 pt-2">
        <div className="max-w-xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Fluxo Completo · Fases 1 a 5
          </p>
          <h2 className="font-display display-tight text-3xl font-extrabold text-foreground sm:text-4xl">
            Rotina executiva pronta de ponta a ponta.
          </h2>
        </div>

        <div className="grid gap-10 sm:grid-cols-3 sm:gap-8">
          {etapasImplantacao.map((etapa) => (
            <div key={etapa.num} className="relative space-y-3 pt-4">
              <span
                aria-hidden="true"
                className="font-display block text-6xl leading-none font-extrabold tracking-[-0.05em] text-primary/15 select-none dark:text-gold/20"
              >
                {etapa.num}
              </span>
              <h3 className="font-display text-lg font-extrabold tracking-tight text-foreground">
                {etapa.titulo}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {etapa.texto}
              </p>
              <Link
                href={etapa.href}
                className="group inline-flex items-center gap-1.5 pt-1 text-xs font-bold uppercase tracking-[0.1em] text-primary"
              >
                <span>{etapa.acao}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
