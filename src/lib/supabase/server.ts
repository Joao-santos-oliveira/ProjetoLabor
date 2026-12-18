import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { getSupabaseEnv, isDevPreviewEnabled } from "@/lib/supabase/env";
import type { Perfil } from "@/types/database";

export async function createClient() {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(
      "Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  const cookieStore = await cookies();

  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Chamado dentro de Server Component onde a escrita de cookies é ignorada;
          // o middleware/proxy atualiza o token normalmente.
        }
      },
    },
  });
}

export interface SessionProfileResult {
  user: User | null;
  perfil: Perfil | null;
  isDevPreview: boolean;
  supabaseConfigured: boolean;
}

const DEV_PREVIEW_PERFIL: Perfil = {
  id: "00000000-0000-0000-0000-000000000001",
  user_id: "00000000-0000-0000-0000-000000000001",
  nome: "Administrador (Prévia Local)",
  email: "admin@laborconsultoria.local",
  papel: "admin",
  ativo: true,
  criado_em: "2026-12-08T00:00:00.000Z",
  atualizado_em: "2026-12-08T00:00:00.000Z",
  arquivado_em: null,
};

export async function getCurrentSessionProfile(): Promise<SessionProfileResult> {
  const env = getSupabaseEnv();
  const preview = isDevPreviewEnabled();

  if (!env) {
    return {
      user: null,
      perfil: preview ? DEV_PREVIEW_PERFIL : null,
      isDevPreview: preview,
      supabaseConfigured: false,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      user: null,
      perfil: null,
      isDevPreview: false,
      supabaseConfigured: true,
    };
  }

  const { data: perfil, error: perfilError } = await supabase
    .from("perfis")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle<Perfil>();

  if (perfilError) {
    console.error("ERRO PERFIS:", perfilError);
  }

  return {
    user,
    perfil: perfil ?? null,
    isDevPreview: false,
    supabaseConfigured: true,
  };
}
