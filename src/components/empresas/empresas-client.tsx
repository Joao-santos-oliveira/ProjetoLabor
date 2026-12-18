"use client";

import * as React from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Archive,
  ArrowUpRight,
  Building2,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import {
  arquivarEmpresaAction,
  atualizarEmpresaAction,
  criarEmpresaAction,
} from "@/app/(app)/empresas/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import {
  classificarAlertaContrato,
  diasParaVencimento,
  gerarCsvEmpresas,
} from "@/lib/contracts";
import { formatarDocumento, limparDocumento } from "@/lib/documents";
import {
  empresaSchema,
  type EmpresaFormInput,
} from "@/lib/validators/empresas";
import type {
  EmpresaComRelacoes,
  StatusEmpresa,
  TipoConsultoria,
} from "@/types/database";

interface EmpresasClientProps {
  empresasIniciais: EmpresaComRelacoes[];
  tiposConsultoria: TipoConsultoria[];
  podeEditar: boolean;
  isDevPreview: boolean;
}

type FiltroStatus = "ativas" | "encerradas" | "arquivadas" | "todas";

export function EmpresasClient({
  empresasIniciais,
  tiposConsultoria,
  podeEditar,
  isDevPreview,
}: EmpresasClientProps) {
  const [empresas, setEmpresas] =
    React.useState<EmpresaComRelacoes[]>(empresasIniciais);
  const [busca, setBusca] = React.useState("");
  const [filtroStatus, setFiltroStatus] =
    React.useState<FiltroStatus>("ativas");
  const [filtroTipo, setFiltroTipo] = React.useState<string>("todos");
  const [ordenacao, setOrdenacao] = React.useState<"recentes" | "nome">(
    "recentes"
  );

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editando, setEditando] = React.useState<EmpresaComRelacoes | null>(
    null
  );
  const [salvando, setSalvando] = React.useState(false);

  const form = useForm<EmpresaFormInput>({
    resolver: zodResolver(empresaSchema),
    defaultValues: {
      nome: "",
      proprietario: "",
      documento: "",
      endereco: "",
      tipo_consultoria_id: null,
      status: "ativa",
    },
  });

  const tipoSelecionado = useWatch({
    control: form.control,
    name: "tipo_consultoria_id",
  });
  const statusSelecionado = useWatch({
    control: form.control,
    name: "status",
  });

  function abrirNovo() {
    setEditando(null);
    form.reset({
      nome: "",
      proprietario: "",
      documento: "",
      endereco: "",
      tipo_consultoria_id: tiposConsultoria[0]?.id ?? null,
      status: "ativa",
    });
    setDialogOpen(true);
  }

  function abrirEdicao(emp: EmpresaComRelacoes) {
    setEditando(emp);
    form.reset({
      nome: emp.nome,
      proprietario: emp.proprietario,
      documento: formatarDocumento(emp.documento) === "A informar" ? "" : formatarDocumento(emp.documento),
      endereco: emp.endereco,
      tipo_consultoria_id: emp.tipo_consultoria_id,
      status: emp.status,
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: EmpresaFormInput) {
    setSalvando(true);
    const tipoNome =
      tiposConsultoria.find((t) => t.id === values.tipo_consultoria_id)?.nome ??
      null;

    if (editando) {
      const res = await atualizarEmpresaAction(editando.id, values);
      setSalvando(false);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }

      if (isDevPreview) {
        setEmpresas((prev) =>
          prev.map((item) =>
            item.id === editando.id
              ? {
                  ...item,
                  nome: values.nome.trim(),
                  proprietario: values.proprietario.trim(),
                  documento: limparDocumento(values.documento),
                  endereco: values.endereco?.trim() ?? "",
                  tipo_consultoria_id: values.tipo_consultoria_id ?? null,
                  tipo_consultoria_nome: tipoNome,
                  status: (values.status ?? "ativa") as StatusEmpresa,
                  atualizado_em: new Date().toISOString(),
                }
              : item
          )
        );
      }

      toast.success(res.message);
      setDialogOpen(false);
      return;
    }

    const res = await criarEmpresaAction(values);
    setSalvando(false);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    if (isDevPreview) {
      const agora = new Date().toISOString();
      const nova: EmpresaComRelacoes = {
        id: res.id ?? `emp-local-${crypto.randomUUID()}`,
        nome: values.nome.trim(),
        proprietario: values.proprietario.trim(),
        documento: limparDocumento(values.documento),
        endereco: values.endereco?.trim() ?? "",
        tipo_consultoria_id: values.tipo_consultoria_id ?? null,
        tipo_consultoria_nome: tipoNome,
        status: (values.status ?? "ativa") as StatusEmpresa,
        contratos_ativos: 0,
        proximo_vencimento: null,
        criado_em: agora,
        atualizado_em: agora,
        arquivado_em: null,
      };
      setEmpresas((prev) => [nova, ...prev]);
    }

    toast.success(res.message);
    setDialogOpen(false);
  }

  async function handleArquivar(emp: EmpresaComRelacoes) {
    const vaiArquivar = emp.arquivado_em === null;
    const res = await arquivarEmpresaAction(emp.id, vaiArquivar);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    const novoArquivado = vaiArquivar ? new Date().toISOString() : null;
    if (isDevPreview) {
      setEmpresas((prev) =>
        prev.map((item) =>
          item.id === emp.id ? { ...item, arquivado_em: novoArquivado } : item
        )
      );
    }

    if (vaiArquivar) {
      toast.success(`${emp.nome} foi arquivada.`, {
        action: {
          label: "Desfazer",
          onClick: async () => {
            const undo = await arquivarEmpresaAction(emp.id, false);
            if (undo.ok) {
              if (isDevPreview) {
                setEmpresas((prev) =>
                  prev.map((item) =>
                    item.id === emp.id ? { ...item, arquivado_em: null } : item
                  )
                );
              }
              toast.success(`${emp.nome} restaurada.`);
            }
          },
        },
      });
    } else {
      toast.success(`${emp.nome} restaurada.`);
    }
  }

  const filtradas = React.useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const termoDigitos = limparDocumento(busca);

    return empresas
      .filter((emp) => {
        const arquivada = emp.arquivado_em !== null;
        if (filtroStatus === "arquivadas" && !arquivada) return false;
        if (filtroStatus === "ativas" && (arquivada || emp.status !== "ativa"))
          return false;
        if (
          filtroStatus === "encerradas" &&
          (arquivada || emp.status !== "encerrada")
        )
          return false;

        if (
          filtroTipo !== "todos" &&
          emp.tipo_consultoria_id !== filtroTipo
        ) {
          return false;
        }

        if (!termo) return true;
        return (
          emp.nome.toLowerCase().includes(termo) ||
          emp.proprietario.toLowerCase().includes(termo) ||
          (termoDigitos.length > 0 && emp.documento.includes(termoDigitos))
        );
      })
      .sort((a, b) => {
        if (ordenacao === "nome") return a.nome.localeCompare(b.nome, "pt-BR");
        return b.criado_em.localeCompare(a.criado_em);
      });
  }, [empresas, busca, filtroStatus, filtroTipo, ordenacao]);

  function exportarCsv() {
    const csv = gerarCsvEmpresas(filtradas);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `labor-empresas-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`${filtradas.length} empresa(s) exportada(s) em CSV.`);
  }

  return (
    <div className="space-y-8 pt-2 pb-10">
      {/* Cabeçalho aberto */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Fase 2 · Cadastro Central
          </p>
          <h1 className="font-display display-tight text-4xl font-extrabold text-foreground sm:text-5xl">
            Empresas Atendidas.
          </h1>
          <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
            Cadastro pesquisável com proprietário, CNPJ/CPF validado e histórico
            permanente de contratos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="default" onClick={exportarCsv}>
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>
          {podeEditar && (
            <Button size="default" onClick={abrirNovo}>
              <Plus className="h-4 w-4" />
              Nova empresa
            </Button>
          )}
        </div>
      </div>

      {/* Barra de busca e filtros */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-soft lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por empresa, proprietário ou CNPJ/CPF..."
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={filtroStatus}
            onValueChange={(v) => setFiltroStatus(v as FiltroStatus)}
          >
            <SelectTrigger className="w-36 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ativas">Ativas</SelectItem>
              <SelectItem value="encerradas">Encerradas</SelectItem>
              <SelectItem value="arquivadas">Arquivadas</SelectItem>
              <SelectItem value="todas">Todas</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filtroTipo} onValueChange={setFiltroTipo}>
            <SelectTrigger className="w-48 rounded-xl">
              <SelectValue placeholder="Tipo de consultoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os tipos</SelectItem>
              {tiposConsultoria.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={ordenacao}
            onValueChange={(v) => setOrdenacao(v as "recentes" | "nome")}
          >
            <SelectTrigger className="w-36 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recentes">Mais recentes</SelectItem>
              <SelectItem value="nome">Nome A–Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Lista responsiva */}
      {filtradas.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <Building2 className="h-8 w-8 text-muted-foreground/60" />
          <p className="font-display mt-3 text-lg font-bold text-foreground">
            Nenhuma empresa encontrada
          </p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Ajuste os filtros de busca ou cadastre a primeira empresa atendida
            pela Labor.
          </p>
          {podeEditar && (
            <Button className="mt-5" onClick={abrirNovo}>
              <Plus className="h-4 w-4" />
              Cadastrar empresa
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Tabela Desktop */}
          <div className="hidden overflow-hidden rounded-2xl border border-border/80 bg-card shadow-soft md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-5 py-3.5">Empresa</th>
                  <th className="px-5 py-3.5">CNPJ / CPF</th>
                  <th className="px-5 py-3.5">Consultoria</th>
                  <th className="px-5 py-3.5">Contratos</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtradas.map((emp) => {
                  const arquivada = emp.arquivado_em !== null;
                  const alertaVenc = emp.proximo_vencimento
                    ? classificarAlertaContrato("ativo", emp.proximo_vencimento)
                    : null;
                  const dias = emp.proximo_vencimento
                    ? diasParaVencimento(emp.proximo_vencimento)
                    : null;

                  return (
                    <tr
                      key={emp.id}
                      className="group transition-colors hover:bg-secondary/30"
                    >
                      <td className="px-5 py-4">
                        <Link
                          href={`/empresas/${emp.id}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-primary"
                        >
                          <span>{emp.nome}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {emp.proprietario}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-muted-foreground tabular-nums">
                        {formatarDocumento(emp.documento)}
                      </td>
                      <td className="px-5 py-4 text-xs text-foreground">
                        {emp.tipo_consultoria_nome ?? "—"}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1">
                          <span className="text-xs font-semibold tabular-nums">
                            {emp.contratos_ativos} ativo(s)
                          </span>
                          {alertaVenc &&
                            (alertaVenc === "critico" ||
                              alertaVenc === "atencao" ||
                              alertaVenc === "vencido") &&
                            dias !== null && (
                              <span className="text-[11px] font-semibold text-warning">
                                {dias < 0
                                  ? `Vencido há ${Math.abs(dias)}d`
                                  : `Vence em ${dias}d`}
                              </span>
                            )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {arquivada ? (
                          <Badge variant="secondary">Arquivada</Badge>
                        ) : emp.status === "ativa" ? (
                          <Badge variant="success">Ativa</Badge>
                        ) : (
                          <Badge variant="outline">Encerrada</Badge>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/empresas/${emp.id}`}>Abrir</Link>
                          </Button>
                          {podeEditar && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => abrirEdicao(emp)}
                                aria-label={`Editar ${emp.nome}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleArquivar(emp)}
                                aria-label={
                                  arquivada
                                    ? `Restaurar ${emp.nome}`
                                    : `Arquivar ${emp.nome}`
                                }
                              >
                                {arquivada ? (
                                  <RotateCcw className="h-3.5 w-3.5" />
                                ) : (
                                  <Archive className="h-3.5 w-3.5" />
                                )}
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Cartões Mobile */}
          <div className="space-y-3 md:hidden">
            {filtradas.map((emp) => {
              const arquivada = emp.arquivado_em !== null;
              return (
                <div
                  key={emp.id}
                  className="space-y-3 rounded-2xl border border-border/80 bg-card p-4 shadow-soft"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/empresas/${emp.id}`}
                        className="font-display text-base font-bold text-foreground hover:text-primary"
                      >
                        {emp.nome}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {emp.proprietario} · {formatarDocumento(emp.documento)}
                      </p>
                    </div>
                    <Badge
                      variant={
                        arquivada
                          ? "secondary"
                          : emp.status === "ativa"
                            ? "success"
                            : "outline"
                      }
                    >
                      {arquivada
                        ? "Arquivada"
                        : emp.status === "ativa"
                          ? "Ativa"
                          : "Encerrada"}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                    <span className="text-muted-foreground">
                      {emp.tipo_consultoria_nome ?? "Sem tipo"} ·{" "}
                      {emp.contratos_ativos} contrato(s)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/empresas/${emp.id}`}>Ficha</Link>
                      </Button>
                      {podeEditar && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => abrirEdicao(emp)}
                        >
                          Editar
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Modal Nova / Editar Empresa */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editando ? "Editar empresa" : "Nova empresa atendida"}
            </DialogTitle>
            <DialogDescription>
              O CPF ou CNPJ pode ser informado depois. Quando preenchido, será validado antes de gravar.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="emp-nome">Razão social / Nome fantasia</Label>
              <Input
                id="emp-nome"
                placeholder="Ex.: Construtora Alvorada Ltda."
                {...form.register("nome")}
              />
              {form.formState.errors.nome && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.nome.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="emp-prop">Proprietário / Sócio</Label>
                <Input
                  id="emp-prop"
                  placeholder="Nome completo"
                  {...form.register("proprietario")}
                />
                {form.formState.errors.proprietario && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.proprietario.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="emp-doc">CNPJ ou CPF</Label>
                <Input
                  id="emp-doc"
                  placeholder="Opcional · informar depois"
                  {...form.register("documento")}
                />
                {form.formState.errors.documento && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.documento.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="emp-end">Endereço</Label>
              <Input
                id="emp-end"
                placeholder="Rua, número, bairro, cidade/UF"
                {...form.register("endereco")}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="emp-tipo">Tipo de consultoria</Label>
                <Select
                  value={tipoSelecionado ?? "nenhum"}
                  onValueChange={(v) =>
                    form.setValue(
                      "tipo_consultoria_id",
                      v === "nenhum" ? null : v
                    )
                  }
                >
                  <SelectTrigger id="emp-tipo">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhum">Não definido</SelectItem>
                    {tiposConsultoria.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="emp-status">Status</Label>
                <Select
                  value={statusSelecionado ?? "ativa"}
                  onValueChange={(v) =>
                    form.setValue("status", v as StatusEmpresa)
                  }
                >
                  <SelectTrigger id="emp-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativa">Ativa</SelectItem>
                    <SelectItem value="encerrada">Encerrada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={salvando}>
                {salvando
                  ? "Salvando..."
                  : editando
                    ? "Salvar alterações"
                    : "Cadastrar empresa"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
