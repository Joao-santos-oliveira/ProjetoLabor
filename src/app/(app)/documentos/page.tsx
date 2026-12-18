import { DocumentosClient } from "@/components/documentos/documentos-client";
import { listarRecibos } from "@/lib/data/documentos";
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

interface DocumentosPageProps {
  searchParams: Promise<{
    empresa?: string;
    aba?: string;
    favorecido?: string;
    valor?: string;
    referente?: string;
  }>;
}

export default async function DocumentosPage({
  searchParams,
}: DocumentosPageProps) {
  const params = await searchParams;
  const [
    { perfil, isDevPreview },
    empresas,
    recibos,
    categorias,
    contas,
    lancamentos,
    notinhas,
  ] = await Promise.all([
    getCurrentSessionProfile(),
    listarEmpresas(),
    listarRecibos(),
    listarCategorias(),
    listarContasBancarias(),
    listarLancamentos(),
    listarNotinhas(),
  ]);

  const empresasVisiveis = empresas.filter((e) => e.arquivado_em === null);
  const podeEditar =
    isDevPreview || (perfil ? podeEditarDados(perfil.papel) : false);

  return (
    <DocumentosClient
      empresas={empresasVisiveis}
      recibosIniciais={recibos}
      categorias={categorias}
      contas={contas}
      lancamentos={lancamentos}
      notinhas={notinhas}
      empresaInicialId={params.empresa}
      abaInicial={params.aba}
      favorecidoInicial={params.favorecido}
      valorInicial={params.valor}
      referenteInicial={params.referente}
      podeEditar={podeEditar}
      isDevPreview={isDevPreview}
    />
  );
}
