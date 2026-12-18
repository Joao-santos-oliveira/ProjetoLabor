import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { LoginShowcase } from "@/components/auth/login-showcase";
import { LaborLogo } from "@/components/brand/labor-logo";
import { isDevPreviewEnabled, isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentSessionProfile } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; setup?: string; redirect?: string }>;
}) {
  const params = await searchParams;
  const supabaseConfigured = isSupabaseConfigured();
  const devPreview = isDevPreviewEnabled();

  if (supabaseConfigured) {
    const { user } = await getCurrentSessionProfile();
    if (user) {
      redirect("/");
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-12">
      {/* Palco visual vivo com 3 planos sobrepostos e parallax */}
      <div className="hidden p-4 lg:col-span-6 lg:flex lg:p-5">
        <LoginShowcase />
      </div>

      {/* Formulário com proporção generosa e tipografia display */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-12 lg:col-span-6">
        <div className="w-full max-w-[430px] space-y-8">
          <div className="flex justify-start lg:hidden">
            <LaborLogo variant="horizontal" />
          </div>

          <LoginForm
            supabaseConfigured={supabaseConfigured}
            devPreviewEnabled={devPreview}
            erroParam={params.erro}
            setupParam={params.setup}
            redirectTo={params.redirect}
          />
        </div>
      </div>
    </div>
  );
}
