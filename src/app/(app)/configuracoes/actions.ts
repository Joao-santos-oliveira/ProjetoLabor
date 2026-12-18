"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, hasServiceRoleKey } from "@/lib/supabase/admin";
import { getAppUrl } from "@/lib/supabase/env";
import { createClient, getCurrentSessionProfile } from "@/lib/supabase/server";
import {
  atualizarPerfilSchema,
  convidarUsuarioSchema,
} from "@/lib/validators/auth";
import type { PapelUsuario } from "@/types/database";

export interface ActionResult {
  ok: boolean;
  message: string;
}

export async function atualizarMeuNomeAction(nome: string): Promise<ActionResult> {
  const parsed = atualizarPerfilSchema.safeParse({ nome });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Nome inválido.",
    };
  }

  const { user, perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: false,
      message: "Modo de prévia local: conecte o Supabase para salvar alterações.",
    };
  }

  if (!user || !perfil) {
    return { ok: false, message: "Sessão expirada. Entre novamente." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("perfis")
    .update({ nome: parsed.data.nome })
    .eq("id", perfil.id);

  if (error) {
    return { ok: false, message: "Não foi possível atualizar seu nome." };
  }

  revalidatePath("/configuracoes");
  revalidatePath("/");
  return { ok: true, message: "Nome atualizado com sucesso." };
}

export async function alterarPapelUsuarioAction(
  perfilId: string,
  novoPapel: PapelUsuario
): Promise<ActionResult> {
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: false,
      message: "Modo de prévia local: conecte o Supabase para alterar perfis.",
    };
  }

  if (!perfil || perfil.papel !== "admin") {
    return { ok: false, message: "Apenas administradores podem alterar papéis." };
  }

  const supabase = await createClient();

  // Impede rebaixar o único administrador ativo
  if (perfil.id === perfilId && novoPapel !== "admin") {
    const { count } = await supabase
      .from("perfis")
      .select("id", { count: "exact", head: true })
      .eq("papel", "admin")
      .eq("ativo", true)
      .is("arquivado_em", null);

    if ((count ?? 0) <= 1) {
      return {
        ok: false,
        message: "Mantenha pelo menos um administrador ativo no sistema.",
      };
    }
  }

  const { error } = await supabase
    .from("perfis")
    .update({ papel: novoPapel })
    .eq("id", perfilId);

  if (error) {
    return { ok: false, message: "Erro ao atualizar perfil de acesso." };
  }

  revalidatePath("/configuracoes");
  return { ok: true, message: "Perfil de acesso atualizado." };
}

export async function arquivarOuRestaurarUsuarioAction(
  perfilId: string,
  arquivar: boolean
): Promise<ActionResult> {
  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: false,
      message: "Modo de prévia local: conecte o Supabase para gerenciar usuários.",
    };
  }

  if (!perfil || perfil.papel !== "admin") {
    return {
      ok: false,
      message: "Apenas administradores podem arquivar ou restaurar usuários.",
    };
  }

  if (arquivar && perfil.id === perfilId) {
    return {
      ok: false,
      message: "Você não pode arquivar o próprio usuário logado.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("perfis")
    .update({
      ativo: !arquivar,
      arquivado_em: arquivar ? new Date().toISOString() : null,
    })
    .eq("id", perfilId);

  if (error) {
    return {
      ok: false,
      message: arquivar
        ? "Não foi possível arquivar o usuário."
        : "Não foi possível restaurar o usuário.",
    };
  }

  revalidatePath("/configuracoes");
  return {
    ok: true,
    message: arquivar ? "Usuário arquivado." : "Usuário restaurado.",
  };
}

export async function convidarUsuarioAction(dados: {
  nome: string;
  email: string;
  papel: PapelUsuario;
}): Promise<ActionResult> {
  const parsed = convidarUsuarioSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados do convite inválidos.",
    };
  }

  const { perfil, isDevPreview } = await getCurrentSessionProfile();
  if (isDevPreview) {
    return {
      ok: false,
      message: "Modo de prévia local: conecte o Supabase para enviar convites.",
    };
  }

  if (!perfil || perfil.papel !== "admin") {
    return {
      ok: false,
      message: "Apenas administradores podem convidar usuários.",
    };
  }

  if (!hasServiceRoleKey()) {
    return {
      ok: false,
      message:
        "Para enviar convites direto por aqui, adicione SUPABASE_SERVICE_ROLE_KEY no .env.local (ou convide pelo painel Authentication -> Users do Supabase).",
    };
  }

  const adminClient = createAdminClient();
  const redirectTo = `${getAppUrl()}/auth/callback?next=/definir-senha`;

  const { error } = await adminClient.auth.admin.inviteUserByEmail(
    parsed.data.email,
    {
      redirectTo,
      data: {
        nome: parsed.data.nome,
        papel: parsed.data.papel,
      },
    }
  );

  if (error) {
    return {
      ok: false,
      message: `Não foi possível enviar o convite: ${error.message}`,
    };
  }

  revalidatePath("/configuracoes");
  return {
    ok: true,
    message: `Convite enviado para ${parsed.data.email}.`,
  };
}
