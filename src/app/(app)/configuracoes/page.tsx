import { SettingsTabs } from "@/components/settings/settings-tabs";
import { podeGerenciarUsuarios, podeVerAuditoria } from "@/lib/permissions";
import { hasServiceRoleKey } from "@/lib/supabase/admin";
import { createClient, getCurrentSessionProfile } from "@/lib/supabase/server";
import type { AuditLog, Perfil } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ConfiguracoesPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string }>;
}) {
  const params = await searchParams;
  const { perfil, isDevPreview, supabaseConfigured } =
    await getCurrentSessionProfile();

  if (!perfil) {
    return null;
  }

  let todosPerfis: Perfil[] = [perfil];
  let auditLogs: AuditLog[] = [];

  if (supabaseConfigured && !isDevPreview) {
    const supabase = await createClient();

    if (podeGerenciarUsuarios(perfil.papel)) {
      const { data: perfisData } = await supabase
        .from("perfis")
        .select("*")
        .order("criado_em", { ascending: true });

      if (perfisData) {
        todosPerfis = perfisData as Perfil[];
      }
    }

    if (podeVerAuditoria(perfil.papel)) {
      const { data: logsData } = await supabase
        .from("audit_log")
        .select("*")
        .order("criado_em", { ascending: false })
        .limit(50);

      if (logsData) {
        auditLogs = logsData as AuditLog[];
      }
    }
  }

  return (
    <SettingsTabs
      abaInicial={params.aba}
      perfil={perfil}
      todosPerfis={todosPerfis}
      auditLogs={auditLogs}
      serviceRoleDisponivel={hasServiceRoleKey()}
      isDevPreview={isDevPreview}
    />
  );
}
