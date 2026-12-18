import { RhClient } from "@/components/rh/rh-client";
import { listarEmpresas } from "@/lib/data/empresas";
import { listarColaboradores, listarRegistrosPonto } from "@/lib/data/rh";
import { podeEditarDados } from "@/lib/permissions";
import { getCurrentSessionProfile } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface RhPageProps {
  searchParams: Promise<{ empresa?: string; aba?: string }>;
}

export default async function RhPage({ searchParams }: RhPageProps) {
  const params = await searchParams;
  const [{ perfil, isDevPreview }, empresas, colaboradores, pontos] =
    await Promise.all([
      getCurrentSessionProfile(),
      listarEmpresas(),
      listarColaboradores(),
      listarRegistrosPonto(),
    ]);

  const empresasVisiveis = empresas.filter((e) => e.arquivado_em === null);
  const podeEditar =
    isDevPreview || (perfil ? podeEditarDados(perfil.papel) : false);

  return (
    <RhClient
      empresas={empresasVisiveis}
      colaboradoresIniciais={colaboradores}
      pontosIniciais={pontos}
      empresaInicialId={params.empresa}
      abaInicial={params.aba}
      podeEditar={podeEditar}
      isDevPreview={isDevPreview}
    />
  );
}
