import { getMockEmpresas } from "@/lib/data/empresas-mock";
import { createClient, getCurrentSessionProfile } from "@/lib/supabase/server";
import type { Recibo, ReciboComEmpresa } from "@/types/database";

export function getMockRecibos(): ReciboComEmpresa[] {
  return [
    {
      id: "rec-1",
      empresa_id: "emp-2",
      empresa_nome: "Empresa 2 — Pousada e Fazenda",
      colaborador_id: "colab-1",
      colaborador_nome: "Maria das Dores",
      numero: 101,
      pagador_recebedor: "MARIA DAS DORES",
      referente_a: "Pagamento de funcionário — competência Dezembro/2026",
      valor_centavos: 55000,
      data_emissao: "2026-12-04",
      forma_pagamento: "PIX",
      pdf_url: null,
      observacao: "Conta Júnior — Nubank.",
      criado_em: "2026-12-04T14:00:00.000Z",
      atualizado_em: "2026-12-04T14:00:00.000Z",
      arquivado_em: null,
    },
    {
      id: "rec-2",
      empresa_id: "emp-1",
      empresa_nome: "Empresa 1 — Hortifruti e Mercearia",
      colaborador_id: null,
      colaborador_nome: null,
      numero: 101,
      pagador_recebedor: "GILSON",
      referente_a: "Pagamento de fornecedor — Dezembro/2026",
      valor_centavos: 52040,
      data_emissao: "2026-12-02",
      forma_pagamento: "PIX",
      pdf_url: null,
      observacao: null,
      criado_em: "2026-12-02T11:20:00.000Z",
      atualizado_em: "2026-12-02T11:20:00.000Z",
      arquivado_em: null,
    },
  ];
}

export async function listarRecibos(
  empresaId?: string
): Promise<ReciboComEmpresa[]> {
  const { isDevPreview, supabaseConfigured } = await getCurrentSessionProfile();
  if (isDevPreview || !supabaseConfigured) {
    const todos = getMockRecibos();
    return empresaId ? todos.filter((r) => r.empresa_id === empresaId) : todos;
  }

  const supabase = await createClient();
  let query = supabase
    .from("recibos")
    .select("*")
    .is("arquivado_em", null)
    .order("numero", { ascending: false });

  if (empresaId) {
    query = query.eq("empresa_id", empresaId);
  }

  const [{ data: recibosData }, { data: empData }] = await Promise.all([
    query,
    supabase.from("empresas").select("id, nome"),
  ]);

  const empMap = new Map<string, string>();
  for (const e of (empData as { id: string; nome: string }[] | null) ??
    getMockEmpresas()) {
    empMap.set(e.id, e.nome);
  }

  return ((recibosData as Recibo[] | null) ?? []).map((r) => ({
    ...r,
    empresa_nome: empMap.get(r.empresa_id) ?? "Empresa",
    colaborador_nome: null,
  }));
}
