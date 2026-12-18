"use server";

import { revalidatePath } from "next/cache";
import { parseMoedaInput } from "@/lib/money";
import { configuracaoFinanceiraSchema, type ConfiguracaoFinanceira } from "@/lib/configuracao-financeira";
import { podeEditarDados } from "@/lib/permissions";
import { createClient, getCurrentSessionProfile } from "@/lib/supabase/server";
import {
  contaBancariaSchema,
  lancamentoSchema,
  notinhaSchema,
  type ContaBancariaFormInput,
  type LancamentoFormInput,
  type NotinhaFormInput,
} from "@/lib/validators/financeiro";
import type { ActionResponse } from "@/app/(app)/empresas/actions";
import type { FormaPagamento, TipoLancamento } from "@/types/database";

export async function abrirCompetenciaFinanceiraAction(empresaId: string, mes: string): Promise<ActionResponse> {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes) || !/^[0-9a-f-]{36}$/i.test(empresaId) && !empresaId.startsWith("emp-")) {
    return { ok: false, message: "Empresa ou mês inválido." };
  }
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) return { ok: true, message: "Mês aberto na prévia local." };
  if (!perfil || !podeEditarDados(perfil.papel)) return { ok: false, message: "Sem permissão para abrir o mês." };
  const supabase = await createClient();
  const { data, error: leitura } = await supabase.from("empresas")
    .select("competencias_financeiras, competencias_arquivadas").eq("id", empresaId).single();
  if (leitura || !data) return { ok: false, message: "Não foi possível consultar os meses da empresa." };
  if (data.competencias_arquivadas?.[mes]) return { ok: false, message: "Restaure o mês arquivado antes de abri-lo." };
  const meses = Array.from(new Set([...(data.competencias_financeiras ?? []), mes])).sort();
  const { error } = await supabase.from("empresas").update({ competencias_financeiras: meses }).eq("id", empresaId);
  if (error) return { ok: false, message: "Não foi possível abrir o mês. Confira a migração de competências." };
  revalidatePath("/financeiro");
  return { ok: true, message: "Mês disponível na planilha." };
}

export async function salvarConfiguracaoFinanceiraAction(
  empresaId: string,
  configuracao: ConfiguracaoFinanceira
): Promise<ActionResponse> {
  const parsed = configuracaoFinanceiraSchema.safeParse(configuracao);
  if (!parsed.success) return { ok: false, message: "Configuração inválida." };
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) return { ok: true, message: "Configuração atualizada na prévia." };
  if (!perfil || !podeEditarDados(perfil.papel)) {
    return { ok: false, message: "Seu perfil não pode editar esta configuração." };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("empresas")
    .update({ configuracao_financeira: parsed.data })
    .eq("id", empresaId);
  if (error) return { ok: false, message: "Não foi possível salvar a configuração. Confira se a migração foi aplicada." };
  revalidatePath("/financeiro");
  return { ok: true, message: "Configuração salva." };
}

export async function criarLancamentoAction(
  dados: LancamentoFormInput
): Promise<ActionResponse> {
  const parsed = lancamentoSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados do lançamento inválidos.",
    };
  }

  const valorCentavos = parseMoedaInput(parsed.data.valor);
  if (valorCentavos === null || valorCentavos <= 0) {
    return { ok: false, message: "Valor do lançamento inválido." };
  }

  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id: `lanc-local-${Date.now()}`,
      message: "Lançamento salvo na prévia local.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return {
      ok: false,
      message: "Seu perfil não tem permissão para registrar lançamentos.",
    };
  }

  const supabase = await createClient();
  if (parsed.data.contrato_id && parsed.data.tipo === "receita") {
    const { data: contrato, error: erroContrato } = await supabase.from("contratos")
      .select("id").eq("id", parsed.data.contrato_id).eq("empresa_id", parsed.data.empresa_id).is("arquivado_em", null).maybeSingle();
    if (erroContrato || !contrato) return { ok: false, message: "Contrato inválido para esta empresa." };
  }
  const { data, error } = await supabase
    .from("lancamentos")
    .insert({
      empresa_id: parsed.data.empresa_id,
      categoria_id: parsed.data.categoria_id,
      contrato_id: parsed.data.tipo === "receita" ? parsed.data.contrato_id || null : null,
      conta_bancaria_id: parsed.data.conta_bancaria_id || null,
      tipo: parsed.data.tipo,
      data_lancamento: parsed.data.data_lancamento,
      competencia: parsed.data.competencia,
      descricao: parsed.data.descricao,
      favorecido: parsed.data.favorecido ?? "",
      valor_centavos: valorCentavos,
      forma_pagamento: parsed.data.forma_pagamento,
      status: parsed.data.status,
      parcela: parsed.data.parcela || null,
      observacao: parsed.data.observacao || null,
    })
    .select("id")
    .single<{ id: string }>();

  if (error) {
    return { ok: false, message: "Não foi possível salvar o lançamento." };
  }

  revalidatePath("/financeiro");
  revalidatePath(`/empresas/${parsed.data.empresa_id}`);
  revalidatePath("/");
  return { ok: true, id: data.id, message: "Lançamento salvo." };
}

export async function atualizarLancamentoInlineAction(
  id: string,
  dados: LancamentoFormInput
): Promise<ActionResponse> {
  const parsed = lancamentoSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const valorCentavos = parseMoedaInput(parsed.data.valor);
  if (valorCentavos === null || valorCentavos <= 0) {
    return { ok: false, message: "Valor inválido." };
  }

  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return { ok: true, id, message: "Linha atualizada na prévia local." };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return { ok: false, message: "Sem permissão para editar lançamentos." };
  }

  const supabase = await createClient();
  if (parsed.data.contrato_id && parsed.data.tipo === "receita") {
    const { data: contrato, error } = await supabase.from("contratos").select("id")
      .eq("id", parsed.data.contrato_id).eq("empresa_id", parsed.data.empresa_id).maybeSingle();
    if (error || !contrato) return { ok: false, message: "Contrato inválido para esta empresa." };
  }
  const { error } = await supabase
    .from("lancamentos")
    .update({
      categoria_id: parsed.data.categoria_id,
      ...(parsed.data.contrato_id !== undefined ? { contrato_id: parsed.data.contrato_id || null } : {}),
      conta_bancaria_id: parsed.data.conta_bancaria_id || null,
      tipo: parsed.data.tipo,
      data_lancamento: parsed.data.data_lancamento,
      competencia: parsed.data.competencia,
      descricao: parsed.data.descricao,
      favorecido: parsed.data.favorecido ?? "",
      valor_centavos: valorCentavos,
      forma_pagamento: parsed.data.forma_pagamento,
      status: parsed.data.status,
      parcela: parsed.data.parcela || null,
      observacao: parsed.data.observacao || null,
    })
    .eq("id", id);

  if (error) {
    return { ok: false, message: "Não foi possível atualizar o lançamento." };
  }

  revalidatePath("/financeiro");
  revalidatePath(`/empresas/${parsed.data.empresa_id}`);
  revalidatePath("/");
  return { ok: true, id, message: "Lançamento atualizado." };
}

export async function arquivarLancamentoAction(
  id: string,
  empresaId: string,
  arquivar: boolean
): Promise<ActionResponse> {
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id,
      message: arquivar ? "Lançamento arquivado." : "Lançamento restaurado.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return { ok: false, message: "Sem permissão para arquivar lançamentos." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("lancamentos")
    .update({ arquivado_em: arquivar ? new Date().toISOString() : null })
    .eq("id", id);

  if (error) {
    return { ok: false, message: "Erro ao alterar arquivamento." };
  }

  revalidatePath("/financeiro");
  revalidatePath(`/empresas/${empresaId}`);
  revalidatePath("/");
  return {
    ok: true,
    id,
    message: arquivar ? "Lançamento arquivado." : "Lançamento restaurado.",
  };
}

export interface ItemImportacaoLoteInput {
  empresa_id: string;
  categoria_id: string;
  conta_bancaria_id: string | null;
  tipo: TipoLancamento;
  data_lancamento: string;
  competencia: string;
  descricao: string;
  favorecido: string;
  valor_centavos: number;
  forma_pagamento: FormaPagamento;
  observacao: string;
}

export async function importarLancamentosLoteAction(
  itens: ItemImportacaoLoteInput[]
): Promise<ActionResponse & { ids?: string[] }> {
  if (!itens.length) {
    return { ok: false, message: "Nenhuma linha válida para importar." };
  }

  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      message: `${itens.length} lançamento(s) importado(s) na prévia local.`,
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return { ok: false, message: "Sem permissão para importar planilhas." };
  }

  const supabase = await createClient();
  const payload = itens.map((it) => ({
    empresa_id: it.empresa_id,
    categoria_id: it.categoria_id,
    conta_bancaria_id: it.conta_bancaria_id,
    tipo: it.tipo,
    data_lancamento: it.data_lancamento,
    competencia: it.competencia,
    descricao: it.descricao,
    favorecido: it.favorecido,
    valor_centavos: it.valor_centavos,
    forma_pagamento: it.forma_pagamento,
    status: it.tipo === "receita" && it.forma_pagamento === "notinha" ? "pendente" as const : "pago" as const,
    observacao: it.observacao || null,
  }));

  const { data, error } = await supabase.from("lancamentos").insert(payload).select("id");
  if (error) {
    return { ok: false, message: "Falha ao gravar o lote importado." };
  }

  revalidatePath("/financeiro");
  revalidatePath("/");
  return {
    ok: true,
    ids: (data as { id: string }[]).map((item) => item.id),
    message: `${itens.length} lançamento(s) importado(s) com sucesso.`,
  };
}

export async function criarContaBancariaAction(
  dados: ContaBancariaFormInput
): Promise<ActionResponse> {
  const parsed = contaBancariaSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados da conta inválidos.",
    };
  }

  const saldoCentavos = parsed.data.saldo_inicial
    ? parseMoedaInput(parsed.data.saldo_inicial) ?? 0
    : 0;

  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id: `conta-local-${Date.now()}`,
      message: "Conta bancária adicionada na prévia local.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return { ok: false, message: "Sem permissão para cadastrar contas." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contas_bancarias")
    .insert({
      empresa_id: parsed.data.empresa_id,
      nome: parsed.data.nome,
      banco: parsed.data.banco,
      numero_conta: parsed.data.numero_conta ?? "",
      responsavel: parsed.data.responsavel ?? "",
      saldo_inicial_centavos: saldoCentavos,
    })
    .select("id")
    .single<{ id: string }>();

  if (error) {
    return { ok: false, message: "Não foi possível salvar a conta bancária." };
  }

  revalidatePath("/financeiro");
  return { ok: true, id: data.id, message: "Conta bancária cadastrada." };
}

export async function criarNotinhaAction(
  dados: NotinhaFormInput
): Promise<ActionResponse> {
  const parsed = notinhaSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados da notinha inválidos.",
    };
  }

  const valorCentavos = parseMoedaInput(parsed.data.valor) ?? 0;
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id: `not-local-${Date.now()}`,
      message: "Notinha registrada na prévia local.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return { ok: false, message: "Sem permissão para registrar notinhas." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notinhas")
    .insert({
      empresa_id: parsed.data.empresa_id,
      data_lancamento: parsed.data.data_lancamento,
      competencia: parsed.data.competencia,
      cliente_descricao: parsed.data.cliente_descricao,
      tipo: parsed.data.tipo,
      valor_centavos: valorCentavos,
      observacao: parsed.data.observacao || null,
    })
    .select("id")
    .single<{ id: string }>();

  if (error) {
    return { ok: false, message: "Não foi possível registrar a notinha." };
  }

  revalidatePath("/financeiro");
  return { ok: true, id: data.id, message: "Notinha registrada." };
}

export async function removerMesFinanceiroAction(empresaId: string, mes: string): Promise<ActionResponse> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(empresaId) ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) {
    return { ok: false, message: "Empresa ou mês inválido." };
  }
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) return { ok: true, message: "Mês removido na prévia." };
  if (!perfil || !podeEditarDados(perfil.papel)) return { ok: false, message: "Sem permissão para remover o mês." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("arquivar_mes_financeiro", { p_empresa: empresaId, p_mes: mes });
  if (error) return { ok: false, message: "Não foi possível remover o mês. Confira a migração." };
  revalidatePath("/financeiro"); revalidatePath(`/empresas/${empresaId}`); revalidatePath("/");
  return { ok: true, message: "Mês removido da planilha. Os registros foram arquivados." };
}

export async function restaurarMesFinanceiroAction(empresaId: string, mes: string): Promise<ActionResponse> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(empresaId) ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return { ok: false, message: "Empresa ou mês inválido." };
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) return { ok: true, message: "Mês restaurado na prévia." };
  if (!perfil || !podeEditarDados(perfil.papel)) return { ok: false, message: "Sem permissão para restaurar o mês." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("restaurar_mes_financeiro", { p_empresa: empresaId, p_mes: mes });
  if (error) return { ok: false, message: "Não foi possível restaurar o mês." };
  revalidatePath("/financeiro"); revalidatePath(`/empresas/${empresaId}`); revalidatePath("/");
  return { ok: true, message: "Mês restaurado." };
}
