export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

function limparPlaceholder(valor: string | undefined): string | null {
  if (!valor) return null;
  const trimmed = valor.trim();
  if (
    !trimmed ||
    trimmed.includes("seu-projeto.supabase.co") ||
    trimmed.includes("sua-anon-key-aqui")
  ) {
    return null;
  }
  return trimmed;
}

export function getSupabaseEnv(): SupabaseEnv | null {
  const url = limparPlaceholder(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = limparPlaceholder(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  if (!url || !anonKey) {
    return null;
  }

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

/**
 * Prévia local permitida APENAS em ambiente de desenvolvimento quando o Supabase
 * ainda não foi configurado e NEXT_PUBLIC_DEV_PREVIEW=true está explícito.
 */
export function isDevPreviewEnabled(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    !isSupabaseConfigured() &&
    process.env.NEXT_PUBLIC_DEV_PREVIEW === "true"
  );
}

export function getAppUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}
