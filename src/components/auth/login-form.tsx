"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "motion/react";
import { ArrowRight, KeyRound, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import {
  loginSchema,
  recuperarSenhaSchema,
  totpSchema,
  type LoginInput,
  type RecuperarSenhaInput,
  type TotpInput,
} from "@/lib/validators/auth";

interface LoginFormProps {
  supabaseConfigured: boolean;
  devPreviewEnabled: boolean;
  erroParam?: string;
  setupParam?: string;
  redirectTo?: string;
}

type EtapaLogin = "credenciais" | "mfa" | "recuperar";

export function LoginForm({
  supabaseConfigured,
  devPreviewEnabled,
  erroParam,
  setupParam,
  redirectTo,
}: LoginFormProps) {
  const router = useRouter();
  const [etapa, setEtapa] = React.useState<EtapaLogin>("credenciais");
  const [mfaFactorId, setMfaFactorId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const loginForm = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const totpForm = useForm<TotpInput>({
    resolver: zodResolver(totpSchema),
    defaultValues: { code: "" },
  });

  const recuperarForm = useForm<RecuperarSenhaInput>({
    resolver: zodResolver(recuperarSenhaSchema),
    defaultValues: { email: "" },
  });

  const destinoPosLogin =
    redirectTo && redirectTo.startsWith("/") ? redirectTo : "/";

  async function onSubmitLogin(values: LoginInput) {
    if (!supabaseConfigured) {
      toast.error("Configure o Supabase antes de autenticar.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        toast.error("E-mail ou senha inválidos.");
        return;
      }

      const { data: aal } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const verifiedTotp = factors?.totp?.find(
        (factor) => factor.status === "verified"
      );

      if (
        verifiedTotp &&
        aal &&
        aal.nextLevel === "aal2" &&
        aal.currentLevel !== "aal2"
      ) {
        setMfaFactorId(verifiedTotp.id);
        setEtapa("mfa");
        toast.info("Informe o código do seu aplicativo autenticador.");
        return;
      }

      await supabase.rpc("fn_registrar_evento_auditoria", {
        p_tabela: "auth",
        p_acao: "LOGIN",
        p_detalhes: { metodo: "senha" },
      });

      toast.success("Bem-vindo ao painel da Labor Consultoria.");
      router.push(destinoPosLogin);
      router.refresh();
    } catch {
      toast.error("Erro ao conectar com o serviço de autenticação.");
    } finally {
      setLoading(false);
    }
  }

  async function onSubmitTotp(values: TotpInput) {
    if (!mfaFactorId) return;

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: mfaFactorId,
        code: values.code,
      });

      if (error) {
        toast.error("Código inválido ou expirado. Tente novamente.");
        return;
      }

      await supabase.rpc("fn_registrar_evento_auditoria", {
        p_tabela: "auth",
        p_acao: "LOGIN",
        p_detalhes: { metodo: "senha+2fa" },
      });

      toast.success("Verificação em duas etapas confirmada.");
      router.push(destinoPosLogin);
      router.refresh();
    } catch {
      toast.error("Não foi possível validar o código 2FA.");
    } finally {
      setLoading(false);
    }
  }

  async function onSubmitRecuperar(values: RecuperarSenhaInput) {
    if (!supabaseConfigured) return;

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/definir-senha`,
      });

      if (error) {
        toast.error("Não foi possível enviar o e-mail de recuperação.");
        return;
      }

      toast.success(
        "Se o e-mail estiver cadastrado, enviaremos um link para redefinir sua senha."
      );
      setEtapa("credenciais");
    } catch {
      toast.error("Erro ao solicitar redefinição de senha.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-7"
    >
      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
          {etapa === "mfa"
            ? "Verificação 2FA"
            : etapa === "recuperar"
              ? "Recuperação de conta"
              : "Labor Consultoria"}
        </p>
        <h1 className="font-display display-tight text-[2.6rem] font-extrabold text-foreground sm:text-[3.1rem]">
          {etapa === "credenciais" && "Entrar."}
          {etapa === "mfa" && "Código 2FA."}
          {etapa === "recuperar" && "Nova senha."}
        </h1>
        <p className="text-base text-muted-foreground">
          {etapa === "credenciais" &&
            "Acesse com o e-mail e a senha do seu convite interno."}
          {etapa === "mfa" &&
            "Digite os 6 dígitos gerados no seu aplicativo autenticador."}
          {etapa === "recuperar" &&
            "Enviaremos um link seguro para redefinir seu acesso."}
        </p>
      </div>

      {erroParam === "perfil_inativo" && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive">
          Seu perfil está arquivado ou inativo. Solicite ao administrador a
          reativação do acesso.
        </div>
      )}

      {erroParam === "link_invalido" && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive">
          O link de convite ou recuperação expirou. Solicite um novo envio.
        </div>
      )}

      {!supabaseConfigured && (
        <div className="space-y-3.5 rounded-2xl border border-border bg-card p-5 text-xs leading-relaxed shadow-soft">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
            </span>
            <span>
              {setupParam === "pendente"
                ? "Conexão com o Supabase pendente"
                : "Prévia local pronta para explorar"}
            </span>
          </div>
          <p className="text-muted-foreground">
            Quando quiser ativar login e banco reais, preencha as chaves do{" "}
            <code>.env.local</code> seguindo <code>docs/GUIA_SUPABASE.md</code>.
          </p>
          {devPreviewEnabled && (
            <Button asChild size="default" variant="default" className="w-full">
              <Link href="/">
                Explorar painel em prévia
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          )}
        </div>
      )}

      {etapa === "credenciais" && (
        <form
          onSubmit={loginForm.handleSubmit(onSubmitLogin)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="nome@laborconsultoria.com.br"
                className="h-12 rounded-2xl pl-10"
                disabled={!supabaseConfigured || loading}
                {...loginForm.register("email")}
              />
            </div>
            {loginForm.formState.errors.email && (
              <p className="text-xs text-destructive">
                {loginForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Senha</Label>
              {supabaseConfigured && (
                <button
                  type="button"
                  onClick={() => setEtapa("recuperar")}
                  className="cursor-pointer text-xs font-semibold text-primary hover:underline"
                >
                  Esqueci minha senha
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className="h-12 rounded-2xl pl-10"
                disabled={!supabaseConfigured || loading}
                {...loginForm.register("password")}
              />
            </div>
            {loginForm.formState.errors.password && (
              <p className="text-xs text-destructive">
                {loginForm.formState.errors.password.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            className="group mt-2 h-12 w-full text-[15px]"
            disabled={!supabaseConfigured || loading}
          >
            <span>{loading ? "Entrando..." : "Entrar no painel"}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Button>
        </form>
      )}

      {etapa === "mfa" && (
        <form
          onSubmit={totpForm.handleSubmit(onSubmitTotp)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="code">Código de 6 dígitos</Label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                className="h-12 rounded-2xl pl-10 tracking-[0.25em] tabular-nums"
                disabled={loading}
                {...totpForm.register("code")}
              />
            </div>
            {totpForm.formState.errors.code && (
              <p className="text-xs text-destructive">
                {totpForm.formState.errors.code.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Button
              type="submit"
              size="lg"
              className="h-12 w-full"
              disabled={loading}
            >
              {loading ? "Validando..." : "Confirmar acesso"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEtapa("credenciais");
                setMfaFactorId(null);
              }}
            >
              Voltar para e-mail e senha
            </Button>
          </div>
        </form>
      )}

      {etapa === "recuperar" && (
        <form
          onSubmit={recuperarForm.handleSubmit(onSubmitRecuperar)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="recover-email">E-mail cadastrado</Label>
            <Input
              id="recover-email"
              type="email"
              placeholder="nome@laborconsultoria.com.br"
              className="h-12 rounded-2xl"
              disabled={loading}
              {...recuperarForm.register("email")}
            />
            {recuperarForm.formState.errors.email && (
              <p className="text-xs text-destructive">
                {recuperarForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Button
              type="submit"
              size="lg"
              className="h-12 w-full"
              disabled={loading}
            >
              {loading ? "Enviando..." : "Enviar link de recuperação"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEtapa("credenciais")}
            >
              Voltar ao login
            </Button>
          </div>
        </form>
      )}

      <p className="text-xs text-muted-foreground">
        Acesso restrito · Novas contas são criadas somente por convite.
      </p>
    </motion.div>
  );
}
