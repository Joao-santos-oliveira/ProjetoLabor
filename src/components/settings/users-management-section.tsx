"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Archive, RotateCcw, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  alterarPapelUsuarioAction,
  arquivarOuRestaurarUsuarioAction,
  convidarUsuarioAction,
} from "@/app/(app)/configuracoes/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PAPEL_DESCRICOES, PAPEL_LABELS } from "@/lib/permissions";
import {
  convidarUsuarioSchema,
  type ConvidarUsuarioInput,
} from "@/lib/validators/auth";
import type { PapelUsuario, Perfil } from "@/types/database";

interface UsersManagementSectionProps {
  perfis: Perfil[];
  meuPerfilId: string;
  serviceRoleDisponivel: boolean;
  isDevPreview: boolean;
}

export function UsersManagementSection({
  perfis,
  meuPerfilId,
  serviceRoleDisponivel,
  isDevPreview,
}: UsersManagementSectionProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [inviting, setInviting] = React.useState(false);

  const inviteForm = useForm<ConvidarUsuarioInput>({
    resolver: zodResolver(convidarUsuarioSchema),
    defaultValues: { nome: "", email: "", papel: "assistente" },
  });

  const papelSelecionado = useWatch({
    control: inviteForm.control,
    name: "papel",
  });

  async function handleAlterarPapel(perfilId: string, novoPapel: PapelUsuario) {
    setPendingId(perfilId);
    const result = await alterarPapelUsuarioAction(perfilId, novoPapel);
    setPendingId(null);

    if (result.ok) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  }

  async function handleArquivar(item: Perfil) {
    const vaiArquivar = item.arquivado_em === null;
    setPendingId(item.id);
    const result = await arquivarOuRestaurarUsuarioAction(item.id, vaiArquivar);
    setPendingId(null);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    if (vaiArquivar) {
      toast.success(`${item.nome} foi arquivado.`, {
        action: {
          label: "Desfazer",
          onClick: async () => {
            const undo = await arquivarOuRestaurarUsuarioAction(item.id, false);
            if (undo.ok) {
              toast.success(`${item.nome} foi restaurado.`);
            } else {
              toast.error(undo.message);
            }
          },
        },
      });
    } else {
      toast.success(`${item.nome} foi restaurado.`);
    }
  }

  async function onSubmitConvite(values: ConvidarUsuarioInput) {
    setInviting(true);
    const result = await convidarUsuarioAction(values);
    setInviting(false);

    if (result.ok) {
      toast.success(result.message);
      inviteForm.reset();
      setDialogOpen(false);
    } else {
      toast.error(result.message);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Usuários e perfis de acesso</CardTitle>
            <CardDescription>
              Contas são criadas apenas por convite. Registros não são
              apagados: usuários desligados são arquivados.
            </CardDescription>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" disabled={isDevPreview}>
                <UserPlus className="h-4 w-4" />
                Convidar usuário
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Convidar novo usuário</DialogTitle>
                <DialogDescription>
                  O convidado receberá um link por e-mail para definir sua
                  própria senha.
                </DialogDescription>
              </DialogHeader>

              {!serviceRoleDisponivel && (
                <div className="rounded-lg border border-warning/35 bg-warning/10 p-3 text-xs text-foreground">
                  Para enviar convites direto pela interface, configure{" "}
                  <code>SUPABASE_SERVICE_ROLE_KEY</code> no{" "}
                  <code>.env.local</code>. Sem ela, você ainda pode convidar pelo
                  painel do Supabase em{" "}
                  <strong>Authentication → Users → Invite user</strong>.
                </div>
              )}

              <form
                onSubmit={inviteForm.handleSubmit(onSubmitConvite)}
                className="space-y-4"
                noValidate
              >
                <div className="space-y-1.5">
                  <Label htmlFor="invite-nome">Nome completo</Label>
                  <Input
                    id="invite-nome"
                    placeholder="Ex.: Maria Silva"
                    {...inviteForm.register("nome")}
                  />
                  {inviteForm.formState.errors.nome && (
                    <p className="text-xs text-destructive">
                      {inviteForm.formState.errors.nome.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="invite-email">E-mail</Label>
                  <Input
                    id="invite-email"
                    type="email"
                    placeholder="assistente@laborconsultoria.com.br"
                    {...inviteForm.register("email")}
                  />
                  {inviteForm.formState.errors.email && (
                    <p className="text-xs text-destructive">
                      {inviteForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="invite-papel">Perfil de acesso</Label>
                  <Select
                    value={papelSelecionado}
                    onValueChange={(value) =>
                      inviteForm.setValue("papel", value as PapelUsuario)
                    }
                  >
                    <SelectTrigger id="invite-papel">
                      <SelectValue placeholder="Selecione o perfil" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="assistente">Assistente</SelectItem>
                      <SelectItem value="leitura">Somente leitura</SelectItem>
                      <SelectItem value="admin">Administrador</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {PAPEL_DESCRICOES[papelSelecionado]}
                  </p>
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={inviting || !serviceRoleDisponivel}
                  >
                    {inviting ? "Enviando..." : "Enviar convite"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          {perfis.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nenhum perfil encontrado.
            </p>
          ) : (
            <>
              {/* Tabela em telas médias/grandes */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="pb-3 font-medium">Usuário</th>
                      <th className="pb-3 font-medium">Perfil</th>
                      <th className="pb-3 font-medium">Status</th>
                      <th className="pb-3 text-right font-medium">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {perfis.map((item) => {
                      const arquivado = item.arquivado_em !== null;
                      const ehVoce = item.id === meuPerfilId;
                      return (
                        <tr key={item.id} className="align-middle">
                          <td className="py-3.5 pr-4">
                            <div className="font-medium text-foreground">
                              {item.nome}{" "}
                              {ehVoce && (
                                <span className="text-xs text-muted-foreground">
                                  (você)
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {item.email}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4">
                            <Select
                              value={item.papel}
                              disabled={
                                pendingId === item.id ||
                                isDevPreview ||
                                arquivado
                              }
                              onValueChange={(value) =>
                                handleAlterarPapel(
                                  item.id,
                                  value as PapelUsuario
                                )
                              }
                            >
                              <SelectTrigger className="w-44">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="admin">
                                  Administrador
                                </SelectItem>
                                <SelectItem value="assistente">
                                  Assistente
                                </SelectItem>
                                <SelectItem value="leitura">
                                  Somente leitura
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="py-3.5 pr-4">
                            {arquivado ? (
                              <Badge variant="secondary">Arquivado</Badge>
                            ) : (
                              <Badge variant="success">Ativo</Badge>
                            )}
                          </td>
                          <td className="py-3.5 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={
                                pendingId === item.id ||
                                isDevPreview ||
                                (ehVoce && !arquivado)
                              }
                              onClick={() => handleArquivar(item)}
                            >
                              {arquivado ? (
                                <>
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  Restaurar
                                </>
                              ) : (
                                <>
                                  <Archive className="h-3.5 w-3.5" />
                                  Arquivar
                                </>
                              )}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Cartões responsivos no celular */}
              <div className="space-y-3 md:hidden">
                {perfis.map((item) => {
                  const arquivado = item.arquivado_em !== null;
                  const ehVoce = item.id === meuPerfilId;
                  return (
                    <div
                      key={item.id}
                      className="space-y-3 rounded-xl border border-border bg-background/60 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {item.nome} {ehVoce && "(você)"}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.email}
                          </p>
                        </div>
                        <Badge variant={arquivado ? "secondary" : "success"}>
                          {arquivado ? "Arquivado" : "Ativo"}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <Select
                          value={item.papel}
                          disabled={
                            pendingId === item.id || isDevPreview || arquivado
                          }
                          onValueChange={(value) =>
                            handleAlterarPapel(item.id, value as PapelUsuario)
                          }
                        >
                          <SelectTrigger className="h-8 flex-1 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Administrador</SelectItem>
                            <SelectItem value="assistente">
                              Assistente
                            </SelectItem>
                            <SelectItem value="leitura">
                              Somente leitura
                            </SelectItem>
                          </SelectContent>
                        </Select>

                        <Button
                          variant="outline"
                          size="sm"
                          disabled={
                            pendingId === item.id ||
                            isDevPreview ||
                            (ehVoce && !arquivado)
                          }
                          onClick={() => handleArquivar(item)}
                        >
                          {arquivado ? "Restaurar" : "Arquivar"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Legenda dos perfis */}
      <div className="grid grid-cols-1 divide-y divide-border rounded-lg border border-border bg-card shadow-[0_1px_2px_rgba(18,30,23,0.04)] md:grid-cols-3 md:divide-x md:divide-y-0">
        {(["admin", "assistente", "leitura"] as PapelUsuario[]).map((papel) => (
          <div key={papel} className="space-y-1.5 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
              {PAPEL_LABELS[papel]}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {PAPEL_DESCRICOES[papel]}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
