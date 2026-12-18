"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  History,
  Monitor,
  Moon,
  Palette,
  Sun,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { atualizarMeuNomeAction } from "@/app/(app)/configuracoes/actions";
import { AuditSection } from "@/components/settings/audit-section";
import { MfaSection } from "@/components/settings/mfa-section";
import { UsersManagementSection } from "@/components/settings/users-management-section";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  PAPEL_DESCRICOES,
  PAPEL_LABELS,
  podeGerenciarUsuarios,
  podeVerAuditoria,
} from "@/lib/permissions";
import {
  atualizarPerfilSchema,
  type AtualizarPerfilInput,
} from "@/lib/validators/auth";
import type { AuditLog, Perfil } from "@/types/database";

interface SettingsTabsProps {
  abaInicial?: string;
  perfil: Perfil;
  todosPerfis: Perfil[];
  auditLogs: AuditLog[];
  serviceRoleDisponivel: boolean;
  isDevPreview: boolean;
}

export function SettingsTabs({
  abaInicial,
  perfil,
  todosPerfis,
  auditLogs,
  serviceRoleDisponivel,
  isDevPreview,
}: SettingsTabsProps) {
  const { theme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [savingName, setSavingName] = React.useState(false);

  const ehAdmin = podeGerenciarUsuarios(perfil.papel);
  const podeAuditar = podeVerAuditoria(perfil.papel);

  const abaValida =
    abaInicial === "usuarios" && ehAdmin
      ? "usuarios"
      : abaInicial === "auditoria" && podeAuditar
        ? "auditoria"
        : abaInicial === "aparencia"
          ? "aparencia"
          : "perfil";

  const perfilForm = useForm<AtualizarPerfilInput>({
    resolver: zodResolver(atualizarPerfilSchema),
    defaultValues: { nome: perfil.nome },
  });

  async function onSubmitNome(values: AtualizarPerfilInput) {
    setSavingName(true);
    const result = await atualizarMeuNomeAction(values.nome);
    setSavingName(false);

    if (result.ok) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  }

  const usuariosPorId = React.useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of todosPerfis) {
      map[p.user_id] = p.nome;
    }
    return map;
  }, [todosPerfis]);

  return (
    <div className="space-y-9 pt-2">
      <div className="space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
          Sistema · Conta e Governança
        </p>
        <h2 className="font-display display-tight text-4xl font-extrabold text-foreground sm:text-5xl">
          Configurações.
        </h2>
        <p className="max-w-xl text-base text-muted-foreground">
          Gerencie seu perfil, verificação em duas etapas, equipe e preferências
          visuais.
        </p>
      </div>

      <Tabs defaultValue={abaValida} className="w-full">
      <TabsList>
        <TabsTrigger value="perfil">
          <User className="h-4 w-4" />
          Meu Perfil & 2FA
        </TabsTrigger>
        {ehAdmin && (
          <TabsTrigger value="usuarios">
            <Users className="h-4 w-4" />
            Usuários e Perfis
          </TabsTrigger>
        )}
        {podeAuditar && (
          <TabsTrigger value="auditoria">
            <History className="h-4 w-4" />
            Auditoria
          </TabsTrigger>
        )}
        <TabsTrigger value="aparencia">
          <Palette className="h-4 w-4" />
          Aparência
        </TabsTrigger>
      </TabsList>

      <TabsContent value="perfil" className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Dados da conta</CardTitle>
                <CardDescription>
                  Seu perfil define o que você pode visualizar e alterar no
                  sistema.
                </CardDescription>
              </div>
              <Badge variant="gold">{PAPEL_LABELS[perfil.papel]}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <form
              onSubmit={perfilForm.handleSubmit(onSubmitNome)}
              className="grid gap-4 sm:grid-cols-2"
              noValidate
            >
              <div className="space-y-1.5">
                <Label htmlFor="nome">Nome de exibição</Label>
                <Input
                  id="nome"
                  disabled={savingName || isDevPreview}
                  {...perfilForm.register("nome")}
                />
                {perfilForm.formState.errors.nome && (
                  <p className="text-xs text-destructive">
                    {perfilForm.formState.errors.nome.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email-readonly">E-mail</Label>
                <Input id="email-readonly" value={perfil.email} disabled />
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <p className="text-xs text-muted-foreground">
                  {PAPEL_DESCRICOES[perfil.papel]}
                </p>
                <Button type="submit" size="sm" disabled={savingName || isDevPreview}>
                  {savingName ? "Salvando..." : "Salvar nome"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <MfaSection papel={perfil.papel} isDevPreview={isDevPreview} />
      </TabsContent>

      {ehAdmin && (
        <TabsContent value="usuarios">
          <UsersManagementSection
            perfis={todosPerfis}
            meuPerfilId={perfil.id}
            serviceRoleDisponivel={serviceRoleDisponivel}
            isDevPreview={isDevPreview}
          />
        </TabsContent>
      )}

      {podeAuditar && (
        <TabsContent value="auditoria">
          <AuditSection logs={auditLogs} usuariosPorId={usuariosPorId} />
        </TabsContent>
      )}

      <TabsContent value="aparencia" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Tema da interface</CardTitle>
            <CardDescription>
              Paleta sóbria derivada da identidade da Labor Consultoria,
              suavizada para conforto visual em uso prolongado.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  id: "light",
                  label: "Claro",
                  desc: "Fundo claro e contraste suave",
                  icon: Sun,
                },
                {
                  id: "dark",
                  label: "Escuro",
                  desc: "Verde-grafite confortável à noite",
                  icon: Moon,
                },
                {
                  id: "system",
                  label: "Automático",
                  desc: "Segue a preferência do dispositivo",
                  icon: Monitor,
                },
              ].map((op) => {
                const Icon = op.icon;
                const ativo = mounted && theme === op.id;
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => setTheme(op.id)}
                    className={`flex cursor-pointer flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all ${
                      ativo
                        ? "border-primary bg-primary/8 ring-1 ring-primary"
                        : "border-border bg-background/60 hover:bg-secondary/60"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${ativo ? "text-primary" : "text-muted-foreground"}`}
                    />
                    <div>
                      <p className="text-sm font-medium">{op.label}</p>
                      <p className="text-xs text-muted-foreground">{op.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                Amostra da paleta Labor
              </p>
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs">
                  <span className="h-3.5 w-3.5 rounded-full bg-primary" />
                  <span>Verde Labor (Primária)</span>
                </div>
                <div className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs">
                  <span className="h-3.5 w-3.5 rounded-full bg-gold" />
                  <span>Dourado Sóbrio (Destaque)</span>
                </div>
                <div className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs">
                  <span className="h-3.5 w-3.5 rounded-full bg-success" />
                  <span>Sucesso</span>
                </div>
                <div className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs">
                  <span className="h-3.5 w-3.5 rounded-full bg-warning" />
                  <span>Alerta</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
    </div>
  );
}
