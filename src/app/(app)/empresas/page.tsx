import { EmpresasClient } from "@/components/empresas/empresas-client";
import { listarEmpresas, listarTiposConsultoria } from "@/lib/data/empresas";
import { podeEditarDados } from "@/lib/permissions";
import { getCurrentSessionProfile } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EmpresasPage() {
  const [{ perfil, isDevPreview }, empresas, tiposConsultoria] =
    await Promise.all([
      getCurrentSessionProfile(),
      listarEmpresas(),
      listarTiposConsultoria(),
    ]);

  return (
    <EmpresasClient
      empresasIniciais={empresas}
      tiposConsultoria={tiposConsultoria}
      podeEditar={isDevPreview || podeEditarDados(perfil?.papel)}
      isDevPreview={isDevPreview}
    />
  );
}
