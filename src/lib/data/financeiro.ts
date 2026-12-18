import {
  getMockContasBancarias,
  getMockLancamentos,
  getMockNotinhas,
  MOCK_CATEGORIAS,
} from "@/lib/data/financeiro-mock";
import { calcularDre } from "@/lib/financeiro";
import { createClient, getCurrentSessionProfile } from "@/lib/supabase/server";
import type {
  Categoria,
  ContaBancaria,
  Lancamento,
  LancamentoComRelacoes,
  Notinha,
} from "@/types/database";

export async function listarCategorias(): Promise<Categoria[]> {
  const { isDevPreview, supabaseConfigured } = await getCurrentSessionProfile();
  if (isDevPreview || !supabaseConfigured) {
    return MOCK_CATEGORIAS;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("categorias")
    .select("*")
    .is("arquivado_em", null)
    .order("nome", { ascending: true });

  return (data as Categoria[] | null) ?? [];
}

export async function listarContasBancarias(
  empresaId?: string
): Promise<ContaBancaria[]> {
  const { isDevPreview, supabaseConfigured } = await getCurrentSessionProfile();
  if (isDevPreview || !supabaseConfigured) {
    const todas = getMockContasBancarias();
    return empresaId ? todas.filter((c) => c.empresa_id === empresaId) : todas;
  }

  const supabase = await createClient();
  let query = supabase
    .from("contas_bancarias")
    .select("*")
    .is("arquivado_em", null)
    .order("nome", { ascending: true });

  if (empresaId) {
    query = query.eq("empresa_id", empresaId);
  }

  const { data } = await query;
  return (data as ContaBancaria[] | null) ?? [];
}

export async function listarLancamentos(
  empresaId?: string
): Promise<LancamentoComRelacoes[]> {
  const { isDevPreview, supabaseConfigured } = await getCurrentSessionProfile();
  if (isDevPreview || !supabaseConfigured) {
    const todos = getMockLancamentos();
    return empresaId ? todos.filter((l) => l.empresa_id === empresaId) : todos;
  }

  const supabase = await createClient();
  let query = supabase
    .from("lancamentos")
    .select("*")
    .is("arquivado_em", null)
    .order("data_lancamento", { ascending: false });

  if (empresaId) {
    query = query.eq("empresa_id", empresaId);
  }

  const [{ data: lancData }, { data: catData }, { data: contasData }] =
    await Promise.all([
      query,
      supabase.from("categorias").select("id, nome, grupo_dre"),
      supabase.from("contas_bancarias").select("id, nome"),
    ]);

  const catMap = new Map<
    string,
    Pick<Categoria, "id" | "nome" | "grupo_dre">
  >();
  for (const c of (catData as Pick<
    Categoria,
    "id" | "nome" | "grupo_dre"
  >[] | null) ?? []) {
    catMap.set(c.id, c);
  }

  const contaMap = new Map<string, string>();
  for (const ct of (contasData as { id: string; nome: string }[] | null) ?? []) {
    contaMap.set(ct.id, ct.nome);
  }

  return ((lancData as Lancamento[] | null) ?? []).map((l) => {
    const cat = catMap.get(l.categoria_id);
    return {
      ...l,
      categoria_nome: cat?.nome ?? "Geral",
      grupo_dre: cat?.grupo_dre ?? "despesa_operacional",
      conta_bancaria_nome: l.conta_bancaria_id
        ? contaMap.get(l.conta_bancaria_id) ?? null
        : null,
    };
  });
}

export async function listarNotinhas(empresaId?: string): Promise<Notinha[]> {
  const { isDevPreview, supabaseConfigured } = await getCurrentSessionProfile();
  if (isDevPreview || !supabaseConfigured) {
    const todas = getMockNotinhas();
    return empresaId ? todas.filter((n) => n.empresa_id === empresaId) : todas;
  }

  const supabase = await createClient();
  let query = supabase
    .from("notinhas")
    .select("*")
    .is("arquivado_em", null)
    .order("data_lancamento", { ascending: false });

  if (empresaId) {
    query = query.eq("empresa_id", empresaId);
  }

  const { data } = await query;
  return (data as Notinha[] | null) ?? [];
}

export async function obterResultadoConsolidadoDre(): Promise<{
  receitaBrutaMesAtualCentavos: number;
  lucroLiquidoMesAtualCentavos: number;
  competenciaReferencia: string;
}> {
  const [lancamentos, categorias] = await Promise.all([
    listarLancamentos(),
    listarCategorias(),
  ]);

  const competencias = Array.from(
    new Set(lancamentos.map((l) => l.competencia))
  ).sort();
  const competenciaReferencia =
    competencias.at(-1) ?? new Date().toISOString().slice(0, 7);

  const dre = calcularDre({
    lancamentos,
    categorias,
    meses: [competenciaReferencia],
    regime: "competencia",
  });

  return {
    receitaBrutaMesAtualCentavos: dre.resumoAcumulado.receitaBrutaCentavos,
    lucroLiquidoMesAtualCentavos: dre.resumoAcumulado.lucroLiquidoCentavos,
    competenciaReferencia,
  };
}
