import { getMockEmpresas } from "@/lib/data/empresas-mock";
import { createClient, getCurrentSessionProfile } from "@/lib/supabase/server";
import type {
  Colaborador,
  ColaboradorComEmpresa,
  RegistroPonto,
} from "@/types/database";

const BASE_TS = {
  criado_em: "2026-12-01T10:00:00.000Z",
  atualizado_em: "2026-12-01T10:00:00.000Z",
  arquivado_em: null,
};

export function getMockColaboradores(): ColaboradorComEmpresa[] {
  return [
    {
      id: "colab-1",
      empresa_id: "emp-2",
      empresa_nome: "Empresa 2 — Pousada e Fazenda",
      nome: "Maria das Dores",
      cargo: "Funcionária da Pousada",
      documento: null,
      // Valor base = último pagamento lançado na planilha (R$ 550,00). Ajustar para o salário real.
      salario_base_centavos: 55000,
      data_admissao: "2026-01-01",
      data_demissao: null,
      status: "ativo",
      ...BASE_TS,
    },
  ];
}

export function getMockRegistrosPonto(): RegistroPonto[] {
  return [];
}
export async function listarColaboradores(
  empresaId?: string
): Promise<ColaboradorComEmpresa[]> {
  const { isDevPreview, supabaseConfigured } = await getCurrentSessionProfile();
  if (isDevPreview || !supabaseConfigured) {
    const todos = getMockColaboradores();
    return empresaId ? todos.filter((c) => c.empresa_id === empresaId) : todos;
  }

  const supabase = await createClient();
  let query = supabase
    .from("colaboradores")
    .select("*")
    .is("arquivado_em", null)
    .order("nome", { ascending: true });

  if (empresaId) {
    query = query.eq("empresa_id", empresaId);
  }

  const [{ data: colabData }, { data: empData }] = await Promise.all([
    query,
    supabase.from("empresas").select("id, nome"),
  ]);

  const empMap = new Map<string, string>();
  for (const e of (empData as { id: string; nome: string }[] | null) ??
    getMockEmpresas()) {
    empMap.set(e.id, e.nome);
  }

  return ((colabData as Colaborador[] | null) ?? []).map((c) => ({
    ...c,
    empresa_nome: empMap.get(c.empresa_id) ?? "Empresa",
  }));
}

export async function listarRegistrosPonto(
  colaboradorId?: string
): Promise<RegistroPonto[]> {
  const { isDevPreview, supabaseConfigured } = await getCurrentSessionProfile();
  if (isDevPreview || !supabaseConfigured) {
    const todos = getMockRegistrosPonto();
    return colaboradorId
      ? todos.filter((p) => p.colaborador_id === colaboradorId)
      : todos;
  }

  const supabase = await createClient();
  let query = supabase
    .from("registros_ponto")
    .select("*")
    .is("arquivado_em", null)
    .order("data", { ascending: false });

  if (colaboradorId) {
    query = query.eq("colaborador_id", colaboradorId);
  }

  const { data } = await query;
  return (data as RegistroPonto[] | null) ?? [];
}

