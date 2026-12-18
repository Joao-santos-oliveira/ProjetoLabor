"use client";

import * as React from "react";
import { ShieldAlert, ShieldCheck, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import type { PapelUsuario } from "@/types/database";

interface TotpFactor {
  id: string;
  friendly_name?: string | null;
  status: string;
}

interface MfaSectionProps {
  papel: PapelUsuario;
  isDevPreview: boolean;
}

export function MfaSection({ papel, isDevPreview }: MfaSectionProps) {
  const [loading, setLoading] = React.useState(false);
  const [factors, setFactors] = React.useState<TotpFactor[]>([]);
  const [enrolling, setEnrolling] = React.useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [verifyCode, setVerifyCode] = React.useState("");

  const carregarFatores = React.useCallback(async () => {
    if (isDevPreview) return;

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (!error && data?.totp) {
        setFactors(data.totp);
      }
    } catch {
      // Ignora erro caso cliente não esteja configurado
    }
  }, [isDevPreview]);

  React.useEffect(() => {
    if (isDevPreview) return;
    let ativo = true;

    const supabase = createClient();
    supabase.auth.mfa
      .listFactors()
      .then(({ data, error }) => {
        if (ativo && !error && data?.totp) {
          setFactors(data.totp);
        }
      })
      .catch(() => {
        // Ignora erro caso cliente não esteja configurado
      });

    return () => {
      ativo = false;
    };
  }, [isDevPreview]);

  const verifiedFactor = factors.find((f) => f.status === "verified");

  async function iniciarCadastro2FA() {
    if (isDevPreview) {
      toast.info("Conecte o Supabase para ativar a verificação em duas etapas.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      // Remove eventuais fatores pendentes antigos antes de gerar um novo
      const unverified = factors.filter((f) => f.status !== "verified");
      for (const f of unverified) {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Autenticador Labor",
      });

      if (error || !data) {
        toast.error("Não foi possível iniciar o cadastro do 2FA.");
        return;
      }

      setEnrolling({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } catch {
      toast.error("Erro ao gerar QR Code do 2FA.");
    } finally {
      setLoading(false);
    }
  }

  async function confirmarCodigo2FA(event: React.FormEvent) {
    event.preventDefault();
    if (!enrolling) return;

    if (!/^\d{6}$/.test(verifyCode.trim())) {
      toast.error("Informe o código de 6 dígitos do aplicativo.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: enrolling.factorId,
        code: verifyCode.trim(),
      });

      if (error) {
        toast.error("Código inválido. Confira o horário do celular e tente novamente.");
        return;
      }

      toast.success("Verificação em duas etapas (2FA) ativada!");
      setEnrolling(null);
      setVerifyCode("");
      await carregarFatores();
    } catch {
      toast.error("Erro ao confirmar código 2FA.");
    } finally {
      setLoading(false);
    }
  }

  async function desativar2FA(factorId: string) {
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) {
        toast.error(
          "Não foi possível remover o 2FA. Faça login recente se necessário."
        );
        return;
      }
      toast.success("2FA removido da sua conta.");
      await carregarFatores();
    } catch {
      toast.error("Erro ao remover 2FA.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card id="2fa">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <CardTitle>Verificação em duas etapas (2FA)</CardTitle>
          </div>
          {verifiedFactor ? (
            <Badge variant="success">Ativo</Badge>
          ) : papel === "admin" ? (
            <Badge variant="warning">Recomendado para Administrador</Badge>
          ) : (
            <Badge variant="secondary">Opcional</Badge>
          )}
        </div>
        <CardDescription>
          Adiciona uma segunda camada de proteção exigindo um código de 6
          dígitos (Google Authenticator, Authy ou similar) após a senha.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {verifiedFactor ? (
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-success/30 bg-success/10 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  Aplicativo autenticador vinculado
                </p>
                <p className="text-xs text-muted-foreground">
                  Dispositivo:{" "}
                  {verifiedFactor.friendly_name || "Autenticador TOTP"}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => desativar2FA(verifiedFactor.id)}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remover 2FA
            </Button>
          </div>
        ) : enrolling ? (
          <form
            onSubmit={confirmarCodigo2FA}
            className="space-y-4 rounded-xl border border-border bg-background/70 p-4"
          >
            <div className="grid gap-5 sm:grid-cols-[180px_1fr] sm:items-center">
              <div className="flex justify-center rounded-lg border border-border bg-white p-2">
                {/* qrCode retornado pelo Supabase é um data URI SVG */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={enrolling.qrCode}
                  alt="QR Code para aplicativo autenticador"
                  className="h-40 w-40"
                />
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium">
                  1. Escaneie o QR Code no aplicativo autenticador
                </p>
                <p className="text-xs text-muted-foreground">
                  Caso não consiga ler a câmera, digite a chave manualmente:
                </p>
                <code className="block rounded-md border border-border bg-muted px-2.5 py-1.5 text-xs break-all select-all">
                  {enrolling.secret}
                </code>

                <div className="space-y-1.5 pt-1">
                  <Label htmlFor="totp-enroll-code">
                    2. Digite o código de 6 dígitos gerado
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="totp-enroll-code"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="000000"
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      className="max-w-[150px] tracking-[0.2em] tabular-nums"
                    />
                    <Button type="submit" disabled={loading}>
                      {loading ? "Confirmando..." : "Ativar 2FA"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setEnrolling(null);
                        setVerifyCode("");
                      }}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        ) : (
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-background/60 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  2FA ainda não configurado nesta conta
                </p>
                <p className="text-xs text-muted-foreground">
                  {papel === "admin"
                    ? "Como administrador, recomenda-se ativar o 2FA antes de cadastrar dados reais."
                    : "Você pode ativar quando desejar para reforçar sua segurança."}
                </p>
              </div>
            </div>

            <Button onClick={iniciarCadastro2FA} disabled={loading}>
              Configurar 2FA
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
