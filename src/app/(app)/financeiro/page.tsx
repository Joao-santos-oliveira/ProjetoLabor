import { FinanceiroClient } from "@/components/financeiro/financeiro-client";
import { listarEmpresas, listarContratos } from "@/lib/data/empresas";
import {
  listarCategorias,
  listarContasBancarias,
  listarLancamentos,
  listarNotinhas,
} from "@/lib/data/financeiro";
import { podeEditarDados } from "@/lib/permissions";
import { getCurrentSessionProfile } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface FinanceiroPageProps {
  searchParams: Promise<{ empresa?: string }>;
}

export default async function FinanceiroPage({
  searchParams,
}: FinanceiroPageProps) {
  const params = await searchParams;
  const [
    { perfil, isDevPreview },
    empresas,
    categorias,
    contas,
    lancamentos,
    notinhas,
    contratos,
  ] = await Promise.all([
    getCurrentSessionProfile(),
    listarEmpresas(),
    listarCategorias(),
    listarContasBancarias(),
    listarLancamentos(),
    listarNotinhas(),
    listarContratos(),
  ]);

  const empresasVisiveis = empresas.filter((e) => e.arquivado_em === null);
  const podeEditar = isDevPreview || (perfil ? podeEditarDados(perfil.papel) : false);

  return (
    <FinanceiroClient
      empresas={empresasVisiveis}
      categorias={categorias}
      contasIniciais={contas}
      lancamentosIniciais={lancamentos}
      notinhasIniciais={notinhas}
      contratos={contratos}
      empresaInicialId={params.empresa}
      podeEditar={podeEditar}
      isDevPreview={isDevPreview}
    />
  );
}
