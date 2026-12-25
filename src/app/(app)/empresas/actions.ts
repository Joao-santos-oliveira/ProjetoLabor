"use server";

import { dataVigenciaValida } from "@/lib/contracts";

import { revalidatePath } from "next/cache";
import { parseMoedaInput } from "@/lib/money";
import { podeEditarDados } from "@/lib/permissions";
import { createClient, getCurrentSessionProfile } from "@/lib/supabase/server";
import {
  contratoSchema,
  empresaSchema,
  type ContratoFormInput,
  type EmpresaFormInput,
} from "@/lib/validators/empresas";

export interface ActionResponse {
  ok: boolean;
  message: string;
  id?: string;
}

export async function criarEmpresaAction(
  dados: EmpresaFormInput
): Promise<ActionResponse> {
  const parsed = empresaSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id: `emp-local-${Date.now()}`,
      message: "Empresa adicionada na prévia local.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return {
      ok: false,
      message: "Seu perfil não tem permissão para cadastrar empresas.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("empresas")
    .insert({
      nome: parsed.data.nome,
      proprietario: parsed.data.proprietario,
      documento: parsed.data.documento,
      endereco: parsed.data.endereco,
      tipo_consultoria_id: parsed.data.tipo_consultoria_id || null,
      status: parsed.data.status,
    })
    .select("id")
    .single<{ id: string }>();

  if (error) {
    return {
      ok: false,
      message: "Não foi possível salvar a empresa no banco de dados.",
    };
  }

  revalidatePath("/empresas");
  revalidatePath("/");
  return { ok: true, id: data.id, message: "Empresa cadastrada com sucesso." };
}

export async function atualizarEmpresaAction(
  id: string,
  dados: EmpresaFormInput
): Promise<ActionResponse> {
  const parsed = empresaSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return { ok: true, id, message: "Empresa atualizada na prévia local." };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return {
      ok: false,
      message: "Seu perfil não tem permissão para editar empresas.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("empresas")
    .update({
      nome: parsed.data.nome,
      proprietario: parsed.data.proprietario,
      documento: parsed.data.documento,
      endereco: parsed.data.endereco,
      tipo_consultoria_id: parsed.data.tipo_consultoria_id || null,
      status: parsed.data.status,
    })
    .eq("id", id);

  if (error) {
    return { ok: false, message: "Não foi possível atualizar a empresa." };
  }

  revalidatePath("/empresas");
  revalidatePath(`/empresas/${id}`);
  revalidatePath("/");
  return { ok: true, id, message: "Empresa atualizada com sucesso." };
}

export async function arquivarEmpresaAction(
  id: string,
  arquivar: boolean
): Promise<ActionResponse> {
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id,
      message: arquivar
        ? "Empresa arquivada na prévia local."
        : "Empresa restaurada na prévia local.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return {
      ok: false,
      message: "Seu perfil não tem permissão para arquivar empresas.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("empresas")
    .update({
      arquivado_em: arquivar ? new Date().toISOString() : null,
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      message: arquivar
        ? "Não foi possível arquivar a empresa."
        : "Não foi possível restaurar a empresa.",
    };
  }

  revalidatePath("/empresas");
  revalidatePath(`/empresas/${id}`);
  revalidatePath("/");
  return {
    ok: true,
    id,
    message: arquivar ? "Empresa arquivada." : "Empresa restaurada.",
  };
}

export async function criarContratoAction(
  dados: ContratoFormInput
): Promise<ActionResponse> {
  const parsed = contratoSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados do contrato inválidos.",
    };
  }

  const valorCentavos = parseMoedaInput(parsed.data.valor);
  if (valorCentavos === null || valorCentavos < 0) {
    return { ok: false, message: "Valor do contrato inválido." };
  }

  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id: `ctr-local-${Date.now()}`,
      message: "Contrato registrado na prévia local.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return {
      ok: false,
      message: "Seu perfil não tem permissão para cadastrar contratos.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contratos")
    .insert({
      empresa_id: parsed.data.empresa_id,
      tipo_consultoria_id: parsed.data.tipo_consultoria_id || null,
      data_inicio: parsed.data.data_inicio,
      data_fim: parsed.data.data_fim,
      valor_centavos: valorCentavos,
      status: parsed.data.status,
      observacao: parsed.data.observacao || null,
      obrigacoes: parsed.data.obrigacoes || null,
    })
    .select("id")
    .single<{ id: string }>();

  if (error) {
    return {
      ok: false,
      message: "Não foi possível salvar o contrato no banco de dados.",
    };
  }

  revalidatePath("/contratos");
  revalidatePath(`/empresas/${parsed.data.empresa_id}`);
  revalidatePath("/empresas");
  revalidatePath("/");
  return { ok: true, id: data.id, message: "Contrato registrado com sucesso." };
}

export async function arquivarContratoAction(
  id: string,
  empresaId: string,
  arquivar: boolean
): Promise<ActionResponse> {
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id,
      message: arquivar
        ? "Contrato arquivado na prévia local."
        : "Contrato restaurado na prévia local.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return {
      ok: false,
      message: "Seu perfil não tem permissão para arquivar contratos.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("contratos")
    .update({
      arquivado_em: arquivar ? new Date().toISOString() : null,
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      message: arquivar
        ? "Não foi possível arquivar o contrato."
        : "Não foi possível restaurar o contrato.",
    };
  }

  revalidatePath("/contratos");
  revalidatePath(`/empresas/${empresaId}`);
  revalidatePath("/");
  return {
    ok: true,
    id,
    message: arquivar ? "Contrato arquivado." : "Contrato restaurado.",
  };
}


export async function atualizarContratoAction(id: string, dados: ContratoFormInput): Promise<ActionResponse> {
  const parsed = contratoSchema.safeParse(dados);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Contrato inválido." };
  const valor = parseMoedaInput(parsed.data.valor);
  if (valor === null || valor < 0) return { ok: false, message: "Valor inválido." };
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) return { ok: true, id, message: "Contrato atualizado na prévia." };
  if (!perfil || !podeEditarDados(perfil.papel)) return { ok: false, message: "Sem permissão para editar contratos." };
  const supabase = await createClient();
  const { error } = await supabase.from("contratos").update({
    tipo_consultoria_id: parsed.data.tipo_consultoria_id || null,
    data_inicio: parsed.data.data_inicio, data_fim: parsed.data.data_fim,
    valor_centavos: valor, status: parsed.data.status,
    observacao: parsed.data.observacao || null, obrigacoes: parsed.data.obrigacoes || null,
  }).eq("id", id);
  if (error) return { ok: false, message: "Não foi possível atualizar o contrato. Confira a migração." };
  revalidatePath("/contratos"); revalidatePath("/financeiro"); revalidatePath("/empresas"); revalidatePath("/");
  return { ok: true, id, message: "Contrato atualizado." };
}

export async function excluirContratoArquivadoAction(id: string): Promise<ActionResponse> {
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) return { ok: true, id, message: "Contrato removido na prévia." };
  if (!perfil || !podeEditarDados(perfil.papel)) return { ok: false, message: "Sem permissão para excluir contratos." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("contratos").delete().eq("id", id).not("arquivado_em", "is", null).select("id");
  if (error || !data?.length) return { ok: false, message: "Contrato não excluído. Arquive-o primeiro ou verifique os vínculos." };
  revalidatePath("/contratos"); revalidatePath("/financeiro"); revalidatePath("/empresas"); revalidatePath("/");
  return { ok: true, id, message: "Contrato excluído definitivamente." };
}

export async function alterarVigenciaContratoAction(id: string, dataFim: string): Promise<ActionResponse> {
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (!isDevPreview && (!perfil || !podeEditarDados(perfil.papel))) {
    return { ok: false, message: "Sem permissão para alterar contratos." };
  }
  if (!dataVigenciaValida(dataFim, "0000-01-01")) return { ok: false, message: "Data inválida." };
  if (isDevPreview) return { ok: true, id, message: "Vigência alterada na prévia." };
  const supabase = await createClient();
  const { data: contrato, error: leitura } = await supabase.from("contratos")
    .select("data_inicio, empresa_id").eq("id", id).is("arquivado_em", null).single();
  if (leitura || !contrato) return { ok: false, message: "Contrato não encontrado ou arquivado." };
  if (!dataVigenciaValida(dataFim, contrato.data_inicio)) {
    return { ok: false, message: "A data final deve ser válida e igual ou posterior ao início." };
  }
  const { error } = await supabase.from("contratos").update({ data_fim: dataFim })
    .eq("id", id).is("arquivado_em", null);
  if (error) return { ok: false, message: "Não foi possível alterar a vigência." };
  revalidatePath("/contratos"); revalidatePath(`/empresas/${contrato.empresa_id}`);
  revalidatePath("/empresas"); revalidatePath("/financeiro"); revalidatePath("/");
  return { ok: true, id, message: "Vigência do contrato atualizada." };
}

export async function anexarContratoAction(id: string, form: FormData): Promise<ActionResponse & { url?: string }> {
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (!isDevPreview && (!perfil || !podeEditarDados(perfil.papel))) return { ok: false, message: "Sem permissão." };
  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size > 900 * 1024 || arquivo.size < 5) {
    return { ok: false, message: "PDF inválido ou maior que 900 KB." };
  }
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  if (bytes.subarray(0, 5).toString() !== "%PDF-") return { ok: false, message: "Selecione um PDF válido." };
  const url = "data:application/pdf;base64," + bytes.toString("base64");
  if (isDevPreview) return { ok: true, message: "Anexado na prévia.", url };
  const supabase = await createClient();
  const { data, error } = await supabase.from("contratos").update({ arquivo_url: url })
    .eq("id", id).is("arquivado_em", null).select("id").maybeSingle();
  if (error || !data) return { ok: false, message: "Não foi possível anexar o contrato." };
  revalidatePath("/contratos"); revalidatePath("/empresas");
  return { ok: true, message: "Contrato anexado.", url };
}
