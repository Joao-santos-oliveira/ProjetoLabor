import { listarLancamentos } from "@/lib/data/financeiro";
import { ContratosClient } from "@/components/contratos/contratos-client";
import {
  listarContratos,
  listarEmpresas,
  listarTiposConsultoria,
} from "@/lib/data/empresas";
import { podeEditarDados } from "@/lib/permissions";
import { getCurrentSessionProfile } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ContratosPage() {
  const [{ perfil, isDevPreview }, contratos, empresas, tiposConsultoria, lancamentos] =
    await Promise.all([
      getCurrentSessionProfile(),
      listarContratos(),
      listarEmpresas(),
      listarTiposConsultoria(),
      listarLancamentos(),
    ]);

  return (
    <ContratosClient
      contratosIniciais={contratos}
      lancamentos={lancamentos}
      empresas={empresas}
      tiposConsultoria={tiposConsultoria}
      podeEditar={isDevPreview || podeEditarDados(perfil?.papel)}
    />
  );
}
