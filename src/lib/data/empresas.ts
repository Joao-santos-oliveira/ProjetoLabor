import { classificarAlertaContrato } from "@/lib/contracts";
import {
  getMockContratos,
  getMockEmpresas,
  getMockHistoricoEmpresa,
  MOCK_TIPOS_CONSULTORIA,
} from "@/lib/data/empresas-mock";
import { createClient, getCurrentSessionProfile } from "@/lib/supabase/server";
import type {
  AuditLog,
  Contrato,
  ContratoComEmpresa,
  Empresa,
  EmpresaComRelacoes,
  TipoConsultoria,
} from "@/types/database";

export async function listarTiposConsultoria(): Promise<TipoConsultoria[]> {
  const { isDevPreview, supabaseConfigured } = await getCurrentSessionProfile();
  if (isDevPreview || !supabaseConfigured) {
    return MOCK_TIPOS_CONSULTORIA;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("tipos_consultoria")
    .select("*")
    .is("arquivado_em", null)
    .order("nome", { ascending: true });

  return (data as TipoConsultoria[] | null) ?? [];
}

export async function listarEmpresas(): Promise<EmpresaComRelacoes[]> {
  const { isDevPreview, supabaseConfigured } = await getCurrentSessionProfile();
  if (isDevPreview || !supabaseConfigured) {
    return getMockEmpresas();
  }

  const supabase = await createClient();
  const [{ data: empresasData }, { data: tiposData }, { data: contratosData }] =
    await Promise.all([
      supabase
        .from("empresas")
        .select("*")
        .order("criado_em", { ascending: false }),
      supabase.from("tipos_consultoria").select("id, nome"),
      supabase
        .from("contratos")
        .select("empresa_id, data_fim, status, arquivado_em")
        .is("arquivado_em", null),
    ]);

  const tiposMap = new Map<string, string>();
  for (const t of (tiposData as { id: string; nome: string }[] | null) ?? []) {
    tiposMap.set(t.id, t.nome);
  }

  const contratosList =
    (contratosData as Pick<
      Contrato,
      "empresa_id" | "data_fim" | "status" | "arquivado_em"
    >[] | null) ?? [];

  return ((empresasData as Empresa[] | null) ?? []).map((emp) => {
    const ativos = contratosList.filter(
      (c) => c.empresa_id === emp.id && c.status === "ativo"
    );
    const proximo =
      ativos
        .map((c) => c.data_fim)
        .sort((a, b) => a.localeCompare(b))[0] ?? null;

    return {
      ...emp,
      tipo_consultoria_nome: emp.tipo_consultoria_id
        ? tiposMap.get(emp.tipo_consultoria_id) ?? null
        : null,
      contratos_ativos: ativos.length,
      proximo_vencimento: proximo,
    };
  });
}

export async function obterEmpresaDetalhes(id: string): Promise<{
  empresa: EmpresaComRelacoes | null;
  contratos: ContratoComEmpresa[];
  historico: AuditLog[];
}> {
  const { isDevPreview, supabaseConfigured } = await getCurrentSessionProfile();
  if (isDevPreview || !supabaseConfigured) {
    const empresa = getMockEmpresas().find((e) => e.id === id) ?? null;
    const contratos = getMockContratos().filter((c) => c.empresa_id === id);
    const historico = empresa ? getMockHistoricoEmpresa(id) : [];
    return { empresa, contratos, historico };
  }

  const supabase = await createClient();
  const { data: empData } = await supabase
    .from("empresas")
    .select("*")
    .eq("id", id)
    .maybeSingle<Empresa>();

  if (!empData) {
    return { empresa: null, contratos: [], historico: [] };
  }

  const [{ data: tiposData }, { data: contratosData }, { data: logsData }] =
    await Promise.all([
      supabase.from("tipos_consultoria").select("id, nome"),
      supabase
        .from("contratos")
        .select("*")
        .eq("empresa_id", id)
        .order("data_fim", { ascending: false }),
      supabase
        .from("audit_log")
        .select("*")
        .eq("registro_id", id)
        .order("criado_em", { ascending: false })
        .limit(30),
    ]);

  const tiposMap = new Map<string, string>();
  for (const t of (tiposData as { id: string; nome: string }[] | null) ?? []) {
    tiposMap.set(t.id, t.nome);
  }

  const contratos: ContratoComEmpresa[] = (
    (contratosData as Contrato[] | null) ?? []
  ).map((c) => ({
    ...c,
    empresa_nome: empData.nome,
    tipo_consultoria_nome: c.tipo_consultoria_id
      ? tiposMap.get(c.tipo_consultoria_id) ?? null
      : null,
  }));

  const ativos = contratos.filter(
    (c) => c.status === "ativo" && c.arquivado_em === null
  );
  const proximo =
    ativos.map((c) => c.data_fim).sort((a, b) => a.localeCompare(b))[0] ?? null;

  const empresa: EmpresaComRelacoes = {
    ...empData,
    tipo_consultoria_nome: empData.tipo_consultoria_id
      ? tiposMap.get(empData.tipo_consultoria_id) ?? null
      : null,
    contratos_ativos: ativos.length,
    proximo_vencimento: proximo,
  };

  return {
    empresa,
    contratos,
    historico: (logsData as AuditLog[] | null) ?? [],
  };
}

export async function listarContratos(): Promise<ContratoComEmpresa[]> {
  const { isDevPreview, supabaseConfigured } = await getCurrentSessionProfile();
  if (isDevPreview || !supabaseConfigured) {
    return getMockContratos();
  }

  const supabase = await createClient();
  const [{ data: contratosData }, { data: empresasData }, { data: tiposData }] =
    await Promise.all([
      supabase
        .from("contratos")
        .select("*")
        .order("data_fim", { ascending: true }),
      supabase.from("empresas").select("id, nome"),
      supabase.from("tipos_consultoria").select("id, nome"),
    ]);

  const empresasMap = new Map<string, string>();
  for (const e of (empresasData as { id: string; nome: string }[] | null) ?? []) {
    empresasMap.set(e.id, e.nome);
  }

  const tiposMap = new Map<string, string>();
  for (const t of (tiposData as { id: string; nome: string }[] | null) ?? []) {
    tiposMap.set(t.id, t.nome);
  }

  return ((contratosData as Contrato[] | null) ?? []).map((c) => ({
    ...c,
    empresa_nome: empresasMap.get(c.empresa_id) ?? "Empresa",
    tipo_consultoria_nome: c.tipo_consultoria_id
      ? tiposMap.get(c.tipo_consultoria_id) ?? null
      : null,
  }));
}

export async function obterResumoDashboardFase2(): Promise<{
  empresasAtivas: number;
  contratosEmRadar: number;
  valorContratosAtivosCentavos: number;
}> {
  const [empresas, contratos] = await Promise.all([
    listarEmpresas(),
    listarContratos(),
  ]);

  const empresasAtivas = empresas.filter(
    (e) => e.status === "ativa" && e.arquivado_em === null
  ).length;

  const contratosAtivos = contratos.filter(
    (c) => c.status === "ativo" && c.arquivado_em === null
  );

  const contratosEmRadar = contratosAtivos.filter((c) => {
    const alerta = classificarAlertaContrato(c.status, c.data_fim);
    return alerta === "vencido" || alerta === "critico" || alerta === "atencao";
  }).length;

  const valorContratosAtivosCentavos = contratosAtivos.reduce(
    (acc, c) => acc + c.valor_centavos,
    0
  );

  return {
    empresasAtivas,
    contratosEmRadar,
    valorContratosAtivosCentavos,
  };
}

