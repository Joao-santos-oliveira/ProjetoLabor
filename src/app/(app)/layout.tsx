import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentSessionProfile } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { perfil, user, isDevPreview, supabaseConfigured } =
    await getCurrentSessionProfile();

  if (!isDevPreview) {
    if (!supabaseConfigured || !user) {
      redirect("/login");
    }

    if (!perfil || !perfil.ativo || perfil.arquivado_em !== null) {
      redirect("/login?erro=perfil_inativo");
    }
  }

  if (!perfil) {
    redirect("/login");
  }

  return (
    <AppShell perfil={perfil} isDevPreview={isDevPreview}>
      {children}
    </AppShell>
  );
}
