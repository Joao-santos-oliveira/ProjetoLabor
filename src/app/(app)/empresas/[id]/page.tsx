import { notFound } from "next/navigation";
import { EmpresaFichaClient } from "@/components/empresas/empresa-ficha-client";
import { listarRecibos } from "@/lib/data/documentos";
import {
  listarTiposConsultoria,
  obterEmpresaDetalhes,
} from "@/lib/data/empresas";
import { listarCategorias, listarLancamentos } from "@/lib/data/financeiro";
import { listarColaboradores } from "@/lib/data/rh";
import { calcularDre } from "@/lib/financeiro";
import { podeEditarDados } from "@/lib/permissions";
import { getCurrentSessionProfile } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EmpresaDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [
    { perfil, isDevPreview },
    detalhes,
    tiposConsultoria,
    lancamentosEmpresa,
    categorias,
    recibosEmpresa,
    colaboradoresEmpresa,
  ] = await Promise.all([
    getCurrentSessionProfile(),
    obterEmpresaDetalhes(id),
    listarTiposConsultoria(),
    listarLancamentos(id),
    listarCategorias(),
    listarRecibos(id),
    listarColaboradores(id),
  ]);

  if (!detalhes.empresa) {
    notFound();
  }

  const competencias = Array.from(
    new Set(lancamentosEmpresa.map((l) => l.competencia))
  ).sort();
  const compRef = competencias.at(-1) ?? "2026-12";
  const dre = calcularDre({
    lancamentos: lancamentosEmpresa,
    categorias,
    meses: [compRef],
    regime: "competencia",
  });

  return (
    <EmpresaFichaClient
      empresa={detalhes.empresa}
      contratosIniciais={detalhes.contratos}
      historico={detalhes.historico}
      tiposConsultoria={tiposConsultoria}
      resumoFinanceiro={{
        competencia: compRef,
        receitaBrutaCentavos: dre.resumoAcumulado.receitaBrutaCentavos,
        ebitdaCentavos: dre.resumoAcumulado.ebitdaCentavos,
        lucroLiquidoCentavos: dre.resumoAcumulado.lucroLiquidoCentavos,
        totalLancamentos: lancamentosEmpresa.length,
      }}
      recibosEmpresa={recibosEmpresa}
      colaboradoresEmpresa={colaboradoresEmpresa}
      podeEditar={isDevPreview || podeEditarDados(perfil?.papel)}
      isDevPreview={isDevPreview}
    />
  );
}
