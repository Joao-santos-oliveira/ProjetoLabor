"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { LaborLogo } from "@/components/brand/labor-logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  definirSenhaSchema,
  type DefinirSenhaInput,
} from "@/lib/validators/auth";

export default function DefinirSenhaPage() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const configured = isSupabaseConfigured();

  const form = useForm<DefinirSenhaInput>({
    resolver: zodResolver(definirSenhaSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values: DefinirSenhaInput) {
    if (!configured) {
      toast.error("Supabase não configurado.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: values.password,
      });

      if (error) {
        toast.error("Não foi possível salvar a senha. Tente abrir o link novamente.");
        return;
      }

      toast.success("Senha definida com sucesso! Redirecionando...");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Erro inesperado ao definir senha.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <LaborLogo variant="horizontal" />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <KeyRound className="h-5 w-5 text-primary" />
              Definir senha de acesso
            </CardTitle>
            <CardDescription>
              Escolha uma senha forte (mínimo 8 caracteres) para acessar o
              sistema da Labor Consultoria.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4"
              noValidate
            >
              <div className="space-y-1.5">
                <Label htmlFor="password">Nova senha</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Mínimo 8 caracteres"
                  disabled={!configured || loading}
                  {...form.register("password")}
                />
                {form.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirmar nova senha</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repita a senha"
                  disabled={!configured || loading}
                  {...form.register("confirmPassword")}
                />
                {form.formState.errors.confirmPassword && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={!configured || loading}
              >
                {loading ? "Salvando..." : "Salvar senha e entrar"}
              </Button>

              <Button asChild variant="ghost" className="w-full">
                <Link href="/login">Voltar ao login</Link>
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
