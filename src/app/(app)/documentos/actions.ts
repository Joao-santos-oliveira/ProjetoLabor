"use server";

import { revalidatePath } from "next/cache";
import { parseMoedaInput } from "@/lib/money";
import { podeEditarDados } from "@/lib/permissions";
import { createClient, getCurrentSessionProfile } from "@/lib/supabase/server";
import {
  reciboSchema,
  type ReciboFormInput,
} from "@/lib/validators/documentos";
import type { ActionResponse } from "@/app/(app)/empresas/actions";

export interface CriarReciboResponse extends ActionResponse {
  numero?: number;
}

export async function emitirReciboAction(
  dados: ReciboFormInput
): Promise<CriarReciboResponse> {
  const parsed = reciboSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados do recibo inválidos.",
    };
  }

  const valorCentavos = parseMoedaInput(parsed.data.valor);
  if (valorCentavos === null || valorCentavos <= 0) {
    return { ok: false, message: "Valor do recibo inválido." };
  }

  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id: `rec-local-${Date.now()}`,
      message: "Recibo emitido na prévia local.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return { ok: false, message: "Sem permissão para emitir recibos." };
  }

  const supabase = await createClient();
  const { data: ultimo } = await supabase
    .from("recibos")
    .select("numero")
    .eq("empresa_id", parsed.data.empresa_id)
    .order("numero", { ascending: false })
    .limit(1)
    .maybeSingle<{ numero: number }>();

  const proximoNumero = (ultimo?.numero ?? 100) + 1;

  const { data, error } = await supabase
    .from("recibos")
    .insert({
      empresa_id: parsed.data.empresa_id,
      colaborador_id: parsed.data.colaborador_id || null,
      numero: proximoNumero,
      pagador_recebedor: parsed.data.pagador_recebedor,
      referente_a: parsed.data.referente_a,
      valor_centavos: valorCentavos,
      data_emissao: parsed.data.data_emissao,
      forma_pagamento: parsed.data.forma_pagamento,
      observacao: parsed.data.observacao || null,
    })
    .select("id, numero")
    .single<{ id: string; numero: number }>();

  if (error) {
    return { ok: false, message: "Não foi possível salvar o recibo." };
  }

  revalidatePath("/documentos");
  revalidatePath(`/empresas/${parsed.data.empresa_id}`);
  return {
    ok: true,
    id: data.id,
    numero: data.numero,
    message: `Recibo nº ${data.numero} emitido com sucesso.`,
  };
}

export async function arquivarReciboAction(
  id: string,
  arquivar: boolean
): Promise<ActionResponse> {
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: true,
      id,
      message: arquivar ? "Recibo arquivado." : "Recibo restaurado.",
    };
  }

  if (!perfil || !podeEditarDados(perfil.papel)) {
    return { ok: false, message: "Sem permissão para arquivar recibos." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("recibos")
    .update({ arquivado_em: arquivar ? new Date().toISOString() : null })
    .eq("id", id);

  if (error) {
    return { ok: false, message: "Não foi possível alterar o recibo." };
  }

  revalidatePath("/documentos");
  return {
    ok: true,
    id,
    message: arquivar ? "Recibo arquivado." : "Recibo restaurado.",
  };
}
