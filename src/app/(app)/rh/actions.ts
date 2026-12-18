"use server";

import { revalidatePath } from "next/cache";
import { parseMoedaInput } from "@/lib/money";
import { podeEditarDados } from "@/lib/permissions";
import { createClient, getCurrentSessionProfile } from "@/lib/supabase/server";
import {
  colaboradorSchema,
  registroPontoSchema,
  type ColaboradorFormInput,
  type RegistroPontoFormInput,
} from "@/lib/validators/rh";
import type { ActionResponse } from "@/app/(app)/empresas/actions";

export async function criarColaboradorAction(
  dados: ColaboradorFormInput
): Promise<ActionResponse> {
  const parsed = colaboradorSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Dados do colaborador inválidos.",
    };
  }

  const salarioCentavos = parseMoedaInput(parsed.data.salario_base);
  if (salarioCentavos === null || salarioCentavos <= 0) {
    return { ok: false, message: "Salário base inválido." };
  }

  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id: `colab-local-${Date.now()}`,
      message: "Colaborador cadastrado na prévia local.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return { ok: false, message: "Sem permissão para cadastrar colaboradores." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("colaboradores")
    .insert({
      empresa_id: parsed.data.empresa_id,
      nome: parsed.data.nome,
      cargo: parsed.data.cargo,
      documento: parsed.data.documento || null,
      salario_base_centavos: salarioCentavos,
      data_admissao: parsed.data.data_admissao,
      status: parsed.data.status,
    })
    .select("id")
    .single<{ id: string }>();

  if (error) {
    return { ok: false, message: "Não foi possível salvar o colaborador." };
  }

  revalidatePath("/rh");
  revalidatePath(`/empresas/${parsed.data.empresa_id}`);
  return { ok: true, id: data.id, message: "Colaborador cadastrado." };
}

export async function arquivarColaboradorAction(
  id: string,
  arquivar: boolean
): Promise<ActionResponse> {
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id,
      message: arquivar ? "Colaborador arquivado." : "Colaborador restaurado.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return { ok: false, message: "Sem permissão para arquivar colaboradores." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("colaboradores")
    .update({ arquivado_em: arquivar ? new Date().toISOString() : null })
    .eq("id", id);

  if (error) {
    return { ok: false, message: "Falha ao alterar arquivamento." };
  }

  revalidatePath("/rh");
  return {
    ok: true,
    id,
    message: arquivar ? "Colaborador arquivado." : "Colaborador restaurado.",
  };
}

export async function registrarPontoAction(
  dados: RegistroPontoFormInput
): Promise<ActionResponse> {
  const parsed = registroPontoSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Registro de ponto inválido.",
    };
  }

  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id: `pt-local-${Date.now()}`,
      message: "Ponto registrado na prévia local.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return { ok: false, message: "Sem permissão para registrar ponto." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("registros_ponto")
    .insert({
      colaborador_id: parsed.data.colaborador_id,
      data: parsed.data.data,
      entrada: parsed.data.faltou ? null : parsed.data.entrada || null,
      intervalo_inicio: parsed.data.faltou
        ? null
        : parsed.data.intervalo_inicio || null,
      intervalo_fim: parsed.data.faltou
        ? null
        : parsed.data.intervalo_fim || null,
      saida: parsed.data.faltou ? null : parsed.data.saida || null,
      faltou: parsed.data.faltou,
      justificada: parsed.data.faltou ? parsed.data.justificada : false,
      observacao: parsed.data.observacao || null,
    })
    .select("id")
    .single<{ id: string }>();

  if (error) {
    return { ok: false, message: "Não foi possível salvar o ponto." };
  }

  revalidatePath("/rh");
  return { ok: true, id: data.id, message: "Ponto salvo." };
}
