"use client";

import * as React from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Building2,
  Calendar,
  FileSignature,
  FileText,
  History,
  MapPin,
  Plus,
  User,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { criarContratoAction } from "@/app/(app)/empresas/actions";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  classificarAlertaContrato,
  diasParaVencimento,
  formatarDataBR,
  progressoVigencia,
} from "@/lib/contracts";
import { formatarDocumento } from "@/lib/documents";
import { formatarMoeda, parseMoedaInput } from "@/lib/money";
import {
  contratoSchema,
  type ContratoFormInput,
} from "@/lib/validators/empresas";
import type {
  AuditLog,
  ColaboradorComEmpresa,
  ContratoComEmpresa,
  EmpresaComRelacoes,
  ReciboComEmpresa,
  StatusContrato,
  TipoConsultoria,
} from "@/types/database";

interface EmpresaFichaClientProps {
  empresa: EmpresaComRelacoes;
  contratosIniciais: ContratoComEmpresa[];
  historico: AuditLog[];
  tiposConsultoria: TipoConsultoria[];
  resumoFinanceiro: {
    competencia: string;
    receitaBrutaCentavos: number;
    ebitdaCentavos: number;
    lucroLiquidoCentavos: number;
    totalLancamentos: number;
  };
  recibosEmpresa: ReciboComEmpresa[];
  colaboradoresEmpresa: ColaboradorComEmpresa[];
  podeEditar: boolean;
  isDevPreview: boolean;
}

export function EmpresaFichaClient({
  empresa,
  contratosIniciais,
  historico,
  tiposConsultoria,
  resumoFinanceiro,
  recibosEmpresa,
  colaboradoresEmpresa,
  podeEditar,
  isDevPreview,
}: EmpresaFichaClientProps) {
  const [contratos, setContratos] =
    React.useState<ContratoComEmpresa[]>(contratosIniciais);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [salvando, setSalvando] = React.useState(false);

  const [datasPadrao] = React.useState(() => {
    const hoje = new Date();
    const proximoAno = new Date(hoje);
    proximoAno.setFullYear(proximoAno.getFullYear() + 1);
    return {
      inicio: hoje.toISOString().slice(0, 10),
      fim: proximoAno.toISOString().slice(0, 10),
    };
  });

  const form = useForm<ContratoFormInput>({
    resolver: zodResolver(contratoSchema),
    defaultValues: {
      empresa_id: empresa.id,
      tipo_consultoria_id: empresa.tipo_consultoria_id,
      data_inicio: datasPadrao.inicio,
      data_fim: datasPadrao.fim,
      valor: "",
      status: "ativo",
      observacao: "",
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

  async function onSubmitContrato(values: ContratoFormInput) {
    setSalvando(true);
    const res = await criarContratoAction(values);
    setSalvando(false);

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    if (isDevPreview) {
      const agora = new Date().toISOString();
      const novo: ContratoComEmpresa = {
        id: res.id ?? `ctr-local-${crypto.randomUUID()}`,
        empresa_id: empresa.id,
        empresa_nome: empresa.nome,
        tipo_consultoria_id: values.tipo_consultoria_id ?? null,
        tipo_consultoria_nome:
          tiposConsultoria.find((t) => t.id === values.tipo_consultoria_id)
            ?.nome ?? null,
        data_inicio: values.data_inicio,
        data_fim: values.data_fim,
        valor_centavos: parseMoedaInput(values.valor) ?? 0,
        status: (values.status ?? "ativo") as StatusContrato,
        arquivo_url: null,
        observacao: values.observacao ?? null,
        criado_em: agora,
        atualizado_em: agora,
        arquivado_em: null,
      };
      setContratos((prev) => [novo, ...prev]);
    }

    toast.success(res.message);
    form.reset();
    setDialogOpen(false);
  }

  return (
    <div className="space-y-8 pt-2 pb-10">
      {/* Voltar + Cabeçalho da Ficha */}
      <div className="space-y-4">
        <Link
          href="/empresas"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para Empresas
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={empresa.status === "ativa" ? "success" : "outline"}
              >
                {empresa.status === "ativa" ? "Ativa" : "Encerrada"}
              </Badge>
              {empresa.tipo_consultoria_nome && (
                <Badge variant="gold">{empresa.tipo_consultoria_nome}</Badge>
              )}
            </div>
            <h1 className="font-display display-tight text-3xl font-extrabold text-foreground sm:text-5xl">
              {empresa.nome}
            </h1>
            <p className="font-mono text-xs text-muted-foreground tabular-nums">
              {formatarDocumento(empresa.documento)}
            </p>
          </div>

          {podeEditar && (
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4" />
              Novo contrato
            </Button>
          )}
        </div>
      </div>

      {/* Abas da Ficha da Empresa */}
      <Tabs defaultValue="resumo" className="w-full">
        <TabsList>
          <TabsTrigger value="resumo">
            <Building2 className="h-4 w-4" />
            Resumo
          </TabsTrigger>
          <TabsTrigger value="contratos">
            <FileSignature className="h-4 w-4" />
            Contratos ({contratos.length})
          </TabsTrigger>
          <TabsTrigger value="financeiro">
            <Wallet className="h-4 w-4" />
            Financeiro
          </TabsTrigger>
          <TabsTrigger value="rh">
            <Users className="h-4 w-4" />
            RH
          </TabsTrigger>
          <TabsTrigger value="documentos">
            <FileText className="h-4 w-4" />
            Documentos
          </TabsTrigger>
          <TabsTrigger value="historico">
            <History className="h-4 w-4" />
            Histórico
          </TabsTrigger>
        </TabsList>

        <TabsContent value="resumo" className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Dados cadastrais</CardTitle>
              <CardDescription>
                Informações principais da empresa atendida.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <User className="h-3.5 w-3.5" />
                  Proprietário / Responsável
                </p>
                <p className="text-sm font-medium">{empresa.proprietario}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">
                  CNPJ / CPF
                </p>
                <p className="font-mono text-sm font-medium tabular-nums">
                  {formatarDocumento(empresa.documento)}
                </p>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  Endereço
                </p>
                <p className="text-sm font-medium">
                  {empresa.endereco || "Não informado"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Situação contratual</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Contratos ativos</span>
                <span className="font-display text-lg font-extrabold tabular-nums">
                  {contratos.filter((c) => c.status === "ativo").length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total histórico</span>
                <span className="font-semibold tabular-nums">
                  {contratos.length}
                </span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contratos" className="space-y-4">
          {contratos.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Nenhum contrato registrado para esta empresa ainda.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {contratos.map((c) => {
                const alerta = classificarAlertaContrato(c.status, c.data_fim);
                const dias = diasParaVencimento(c.data_fim);
                const pct = progressoVigencia(c.data_inicio, c.data_fim);
                return (
                  <Card key={c.id}>
                    <CardContent className="space-y-3 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-base font-bold">
                              {c.tipo_consultoria_nome ?? "Consultoria"}
                            </span>
                            <Badge
                              variant={
                                alerta === "vencido" || alerta === "critico"
                                  ? "destructive"
                                  : alerta === "atencao"
                                    ? "warning"
                                    : c.status === "ativo"
                                      ? "success"
                                      : "secondary"
                              }
                            >
                              {c.status === "ativo"
                                ? dias < 0
                                  ? `Vencido há ${Math.abs(dias)}d`
                                  : dias <= 30
                                    ? `Vence em ${dias}d`
                                    : "Ativo"
                                : c.status === "renovado"
                                  ? "Renovado"
                                  : "Encerrado"}
                            </Badge>
                          </div>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatarDataBR(c.data_inicio)} até{" "}
                            {formatarDataBR(c.data_fim)}
                          </p>
                        </div>

                        <p className="font-display text-lg font-extrabold text-primary tabular-nums">
                          {formatarMoeda(c.valor_centavos)}
                        </p>
                      </div>

                      {c.status === "ativo" && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full rounded-full ${
                              alerta === "critico" || alerta === "vencido"
                                ? "bg-destructive"
                                : alerta === "atencao"
                                  ? "bg-warning"
                                  : "bg-primary"
                            }`}
                          />
                        </div>
                      )}

                      {c.observacao && (
                        <p className="text-xs text-muted-foreground">
                          {c.observacao}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="financeiro">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
              <div>
                <CardTitle>
                  Financeiro & DRE ({resumoFinanceiro.competencia})
                </CardTitle>
                <CardDescription>
                  {resumoFinanceiro.totalLancamentos} lançamento(s) registrados
                  nas planilhas desta empresa.
                </CardDescription>
              </div>
              <Button asChild>
                <Link href={`/financeiro?empresa=${empresa.id}`}>
                  Abrir Planilha & DRE completa
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-muted/40 p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Receita Bruta (ROB)
                </p>
                <p className="mt-1 font-display text-xl font-extrabold text-success tabular-nums">
                  {formatarMoeda(resumoFinanceiro.receitaBrutaCentavos)}
                </p>
              </div>
              <div className="rounded-2xl bg-muted/40 p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  EBITDA Operacional
                </p>
                <p className="mt-1 font-display text-xl font-extrabold tabular-nums">
                  {formatarMoeda(resumoFinanceiro.ebitdaCentavos)}
                </p>
              </div>
              <div className="rounded-2xl bg-surface-sage p-4">
                <p className="text-xs font-semibold text-primary">
                  Resultado Líquido DRE
                </p>
                <p className="mt-1 font-display text-xl font-extrabold text-primary tabular-nums">
                  {formatarMoeda(resumoFinanceiro.lucroLiquidoCentavos)}
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rh">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
              <div>
                <CardTitle>
                  Colaboradores, Ponto, 13º e Férias (
                  {colaboradoresEmpresa.length})
                </CardTitle>
                <CardDescription>
                  Quadro ativo vinculado a {empresa.nome}.
                </CardDescription>
              </div>
              <Button asChild>
                <Link href={`/rh?empresa=${empresa.id}`}>
                  Gerenciar Ponto & 13º/Férias
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {colaboradoresEmpresa.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">
                  Nenhum colaborador cadastrado para esta empresa ainda.
                </p>
              ) : (
                colaboradoresEmpresa.map((col) => (
                  <div
                    key={col.id}
                    className="flex items-center justify-between rounded-2xl border border-border/70 p-3.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold">{col.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        {col.cargo} · Admissão {formatarDataBR(col.data_admissao)}
                      </p>
                    </div>
                    <span className="font-display font-bold text-primary tabular-nums">
                      {formatarMoeda(col.salario_base_centavos)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documentos">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
              <div>
                <CardTitle>
                  Recibos e Relatório Final ({recibosEmpresa.length})
                </CardTitle>
                <CardDescription>
                  Emissão em A4 com identidade da Labor e exportação Excel.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link href={`/documentos?empresa=${empresa.id}&aba=relatorio`}>
                    Relatório Final PDF
                  </Link>
                </Button>
                <Button asChild>
                  <Link href={`/documentos?empresa=${empresa.id}`}>
                    Emitir Recibo
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {recibosEmpresa.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">
                  Nenhum recibo emitido para esta empresa ainda.
                </p>
              ) : (
                recibosEmpresa.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between rounded-2xl border border-border/70 p-3.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold">
                        Recibo Nº {rec.numero} — {rec.pagador_recebedor}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatarDataBR(rec.data_emissao)} · {rec.forma_pagamento}
                      </p>
                    </div>
                    <span className="font-display font-bold text-primary tabular-nums">
                      {formatarMoeda(rec.valor_centavos)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="historico">
          <Card>
            <CardHeader>
              <CardTitle>Linha do tempo (Auditoria)</CardTitle>
              <CardDescription>
                Registro permanente das alterações feitas nesta empresa.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {historico.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Nenhum evento registrado ainda.
                </p>
              ) : (
                <div className="space-y-4 border-l-2 border-border pl-5">
                  {historico.map((ev) => (
                    <div key={ev.id} className="relative space-y-1">
                      <span className="absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full bg-primary" />
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="secondary">{ev.acao}</Badge>
                        <span className="font-semibold text-foreground">
                          {ev.tabela}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {new Intl.DateTimeFormat("pt-BR", {
                            dateStyle: "short",
                            timeStyle: "short",
                          }).format(new Date(ev.criado_em))}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog Novo Contrato */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Novo contrato — {empresa.nome}</DialogTitle>
            <DialogDescription>
              Valores são armazenados em centavos inteiros para precisão total.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmitContrato)}
            className="space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ctr-inicio">Data de início</Label>
                <Input
                  id="ctr-inicio"
                  type="date"
                  {...form.register("data_inicio")}
                />
                {form.formState.errors.data_inicio && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.data_inicio.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ctr-fim">Data final</Label>
                <Input
                  id="ctr-fim"
                  type="date"
                  {...form.register("data_fim")}
                />
                {form.formState.errors.data_fim && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.data_fim.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ctr-valor">Valor (R$)</Label>
                <Input
                  id="ctr-valor"
                  placeholder="3.500,00"
                  {...form.register("valor")}
                />
                {form.formState.errors.valor && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.valor.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ctr-status">Status</Label>
                <Select
                  value={statusSelecionado ?? "ativo"}
                  onValueChange={(v) =>
                    form.setValue("status", v as StatusContrato)
                  }
                >
                  <SelectTrigger id="ctr-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="renovado">Renovado</SelectItem>
                    <SelectItem value="encerrado">Encerrado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ctr-tipo">Tipo de consultoria</Label>
              <Select
                value={tipoSelecionado ?? "nenhum"}
                onValueChange={(v) =>
                  form.setValue(
                    "tipo_consultoria_id",
                    v === "nenhum" ? null : v
                  )
                }
              >
                <SelectTrigger id="ctr-tipo">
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
              <Label htmlFor="ctr-obs">Observação (opcional)</Label>
              <Input
                id="ctr-obs"
                placeholder="Ex.: Renovação anual com reajuste IPCA"
                {...form.register("observacao")}
              />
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
                {salvando ? "Salvando..." : "Registrar contrato"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
