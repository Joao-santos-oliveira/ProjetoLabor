import { FinanceiroClient } from "@/components/financeiro/financeiro-client";
import { listarEmpresas } from "@/lib/data/empresas";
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
  ] = await Promise.all([
    getCurrentSessionProfile(),
    listarEmpresas(),
    listarCategorias(),
    listarContasBancarias(),
    listarLancamentos(),
    listarNotinhas(),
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
      empresaInicialId={params.empresa}
      podeEditar={podeEditar}
      isDevPreview={isDevPreview}
    />
  );
}
