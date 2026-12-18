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
  const [{ perfil, isDevPreview }, contratos, empresas, tiposConsultoria] =
    await Promise.all([
      getCurrentSessionProfile(),
      listarContratos(),
      listarEmpresas(),
      listarTiposConsultoria(),
    ]);

  return (
    <ContratosClient
      contratosIniciais={contratos}
      empresas={empresas}
      tiposConsultoria={tiposConsultoria}
      podeEditar={isDevPreview || podeEditarDados(perfil?.papel)}
      isDevPreview={isDevPreview}
    />
  );
}
