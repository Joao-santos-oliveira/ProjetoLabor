"use client";

import * as React from "react";
import {
  Archive,
  Building2,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Plus,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import {
  arquivarReciboAction,
  emitirReciboAction,
} from "@/app/(app)/documentos/actions";
import { LaborLogo } from "@/components/brand/labor-logo";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatarDataBR } from "@/lib/contracts";
import { formatarDocumento } from "@/lib/documents";
import {
  calcularDre,
  calcularEntradasSaidas,
  formatarCompetenciaCurta,
  formatarCompetenciaExtenso,
} from "@/lib/financeiro";
import { centavosParaReais, formatarMoeda, parseMoedaInput } from "@/lib/money";
import { cn } from "@/lib/utils";
import type {
  Categoria,
  ContaBancaria,
  EmpresaComRelacoes,
  LancamentoComRelacoes,
  Notinha,
  ReciboComEmpresa,
} from "@/types/database";

interface DocumentosClientProps {
  empresas: EmpresaComRelacoes[];
  recibosIniciais: ReciboComEmpresa[];
  categorias: Categoria[];
  contas: ContaBancaria[];
  lancamentos: LancamentoComRelacoes[];
  notinhas: Notinha[];
  empresaInicialId?: string;
  abaInicial?: string;
  favorecidoInicial?: string;
  valorInicial?: string;
  referenteInicial?: string;
  podeEditar: boolean;
  isDevPreview: boolean;
}

export function DocumentosClient({
  empresas,
  recibosIniciais,
  categorias,
  contas,
  lancamentos,
  notinhas,
  empresaInicialId,
  abaInicial,
  favorecidoInicial,
  valorInicial,
  referenteInicial,
  podeEditar,
  isDevPreview,
}: DocumentosClientProps) {
  const [empresaId, setEmpresaId] = React.useState<string>(() => {
    if (empresaInicialId && empresas.some((e) => e.id === empresaInicialId)) {
      return empresaInicialId;
    }
    return empresas[0]?.id ?? "";
  });

  const [competencia, setCompetencia] = React.useState("2026-12");
  const [recibos, setRecibos] =
    React.useState<ReciboComEmpresa[]>(recibosIniciais);

  const [formRecibo, setFormRecibo] = React.useState(() => ({
    pagador_recebedor: favorecidoInicial ?? "",
    referente_a:
      referenteInicial ??
      "Serviços prestados / Pagamento referente à competência Dezembro/2026",
    valor: valorInicial ?? "1.850,00",
    data_emissao: "2026-12-16",
    forma_pagamento: "PIX",
    observacao: "",
  }));

  const [reciboSelecionadoId, setReciboSelecionadoId] = React.useState<
    string | "rascunho"
  >("rascunho");

  const empresaAtual = empresas.find((e) => e.id === empresaId) ?? null;

  const recibosEmpresa = React.useMemo(
    () =>
      recibos.filter(
        (r) => r.empresa_id === empresaId && r.arquivado_em === null
      ),
    [recibos, empresaId]
  );

  const proximoNumero = React.useMemo(() => {
    const maior = recibosEmpresa.reduce(
      (max, r) => (r.numero > max ? r.numero : max),
      100
    );
    return maior + 1;
  }, [recibosEmpresa]);

  const reciboEmPrevia = React.useMemo(() => {
    if (reciboSelecionadoId !== "rascunho") {
      const existente = recibosEmpresa.find(
        (r) => r.id === reciboSelecionadoId
      );
      if (existente) return existente;
    }
    return {
      id: "rascunho",
      empresa_id: empresaId,
      empresa_nome: empresaAtual?.nome ?? "Empresa Cliente",
      colaborador_id: null,
      colaborador_nome: null,
      numero: proximoNumero,
      pagador_recebedor:
        formRecibo.pagador_recebedor || "Nome do Favorecido / Recebedor",
      referente_a: formRecibo.referente_a || "Descrição do pagamento",
      valor_centavos: parseMoedaInput(formRecibo.valor) ?? 0,
      data_emissao: formRecibo.data_emissao,
      forma_pagamento: formRecibo.forma_pagamento,
      pdf_url: null,
      observacao: formRecibo.observacao || null,
      criado_em: "",
      atualizado_em: "",
      arquivado_em: null,
    } satisfies ReciboComEmpresa;
  }, [
    reciboSelecionadoId,
    recibosEmpresa,
    empresaId,
    empresaAtual,
    proximoNumero,
    formRecibo,
  ]);

  // Consolidação para o Relatório Final Executivo do Cliente
  const lancamentosEmpresa = React.useMemo(
    () =>
      lancamentos.filter(
        (l) => l.empresa_id === empresaId && l.arquivado_em === null
      ),
    [lancamentos, empresaId]
  );

  const contasEmpresa = React.useMemo(
    () =>
      contas.filter(
        (c) => c.empresa_id === empresaId && c.arquivado_em === null
      ),
    [contas, empresaId]
  );

  const notinhasEmpresa = React.useMemo(
    () =>
      notinhas.filter(
        (n) => n.empresa_id === empresaId && n.arquivado_em === null
      ),
    [notinhas, empresaId]
  );

  const resumoRelatorio = React.useMemo(
    () =>
      calcularEntradasSaidas({
        lancamentos: lancamentosEmpresa,
        categorias,
        contas: contasEmpresa,
        notinhas: notinhasEmpresa,
        competencia,
      }),
    [
      lancamentosEmpresa,
      categorias,
      contasEmpresa,
      notinhasEmpresa,
      competencia,
    ]
  );

  const dreMes = React.useMemo(
    () =>
      calcularDre({
        lancamentos: lancamentosEmpresa,
        categorias,
        meses: [competencia],
        regime: "competencia",
      }),
    [lancamentosEmpresa, categorias, competencia]
  );

  async function handleEmitirRecibo(e: React.FormEvent) {
    e.preventDefault();
    if (!empresaId) return;

    const res = await emitirReciboAction({
      empresa_id: empresaId,
      ...formRecibo,
    });

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    const numeroFinal = res.numero ?? proximoNumero;
    if (isDevPreview) {
      const agora = new Date().toISOString();
      const novo: ReciboComEmpresa = {
        id: res.id ?? `rec-${crypto.randomUUID()}`,
        empresa_id: empresaId,
        empresa_nome: empresaAtual?.nome ?? "Empresa",
        colaborador_id: null,
        colaborador_nome: null,
        numero: numeroFinal,
        pagador_recebedor: formRecibo.pagador_recebedor,
        referente_a: formRecibo.referente_a,
        valor_centavos: parseMoedaInput(formRecibo.valor) ?? 0,
        data_emissao: formRecibo.data_emissao,
        forma_pagamento: formRecibo.forma_pagamento,
        pdf_url: null,
        observacao: formRecibo.observacao || null,
        criado_em: agora,
        atualizado_em: agora,
        arquivado_em: null,
      };
      setRecibos((prev) => [novo, ...prev]);
      setReciboSelecionadoId(novo.id);
    }

    toast.success(`Recibo nº ${numeroFinal} emitido e pronto para PDF.`);
  }

  async function handleArquivarRecibo(r: ReciboComEmpresa) {
    const res = await arquivarReciboAction(r.id, true);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    const agora = new Date().toISOString();
    setRecibos((prev) =>
      prev.map((item) =>
        item.id === r.id ? { ...item, arquivado_em: agora } : item
      )
    );
    if (reciboSelecionadoId === r.id) {
      setReciboSelecionadoId("rascunho");
    }
    toast("Recibo arquivado.", {
      action: {
        label: "Desfazer",
        onClick: async () => {
          await arquivarReciboAction(r.id, false);
          setRecibos((prev) =>
            prev.map((item) =>
              item.id === r.id ? { ...item, arquivado_em: null } : item
            )
          );
        },
      },
    });
  }

  function imprimirDocumentoAtual() {
    window.print();
  }

  function exportarPacoteExcelMensal() {
    const linhas: string[][] = [
      [
        "RELATORIO FINAL EXECUTIVO — LABOR CONSULTORIA",
        empresaAtual?.nome ?? "",
        competencia,
      ],
      [],
      ["RESUMO DO PERIODO", "VALOR_BRL"],
      [
        "Total de Entradas",
        centavosParaReais(resumoRelatorio.totalEntradasCentavos)
          .toFixed(2)
          .replace(".", ","),
      ],
      [
        "Total de Saidas",
        centavosParaReais(resumoRelatorio.totalSaidasCentavos)
          .toFixed(2)
          .replace(".", ","),
      ],
      [
        "Sobras do Mes",
        centavosParaReais(resumoRelatorio.sobrasCentavos)
          .toFixed(2)
          .replace(".", ","),
      ],
      [],
      ["DRE_LINHA", "VALOR_BRL", "MARGEM_PCT"],
      ...dreMes.linhas.map((l) => [
        `"${l.titulo}"`,
        centavosParaReais(l.acumuladoCentavos).toFixed(2).replace(".", ","),
        l.margemSobRobPct !== null ? `${l.margemSobRobPct.toFixed(1)}%` : "-",
      ]),
    ];

    const csv = "\uFEFF" + linhas.map((r) => r.join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio-final-${empresaAtual?.nome.toLowerCase().replace(/\s+/g, "-") ?? "cliente"}-${competencia}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Pacote mensal exportado para Excel (.csv UTF-8).");
  }

  return (
    <div className="space-y-8 pt-2 pb-12">
      {/* Cabeçalho (oculto na impressão A4) */}
      <div className="no-print flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Documentos · Recibos & Relatório Final
          </p>
          <h1 className="font-display display-tight text-4xl font-extrabold text-foreground sm:text-5xl">
            Documentos prontos para o cliente.
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Pré-visualize o documento A4 com a identidade da Labor na tela antes
            de imprimir, salvar em PDF ou exportar para Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={empresaId} onValueChange={setEmpresaId}>
            <SelectTrigger className="w-[235px] bg-card shadow-soft">
              <Building2 className="mr-1.5 h-4 w-4 text-primary" />
              <SelectValue placeholder="Selecione a empresa" />
            </SelectTrigger>
            <SelectContent>
              {empresas.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={competencia} onValueChange={setCompetencia}>
            <SelectTrigger className="w-[145px] bg-card shadow-soft">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["2026-08", "2026-09", "2026-10", "2026-11", "2026-12"].map((m) => (
                <SelectItem key={m} value={m}>
                  {formatarCompetenciaCurta(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs
        defaultValue={abaInicial === "relatorio" ? "relatorio" : "recibos"}
        className="w-full space-y-6"
      >
        <TabsList className="no-print">
          <TabsTrigger value="recibos">
            <FileCheck2 className="h-4 w-4" />
            Recibos Numerados ({recibosEmpresa.length})
          </TabsTrigger>
          <TabsTrigger value="relatorio">
            <FileText className="h-4 w-4" />
            Relatório Final Executivo (PDF / Excel)
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: EMISSOR E PRÉ-VISUALIZAÇÃO A4 DE RECIBOS */}
        <TabsContent value="recibos" className="grid gap-8 lg:grid-cols-12">
          <div className="no-print space-y-6 lg:col-span-5">
            {podeEditar && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Emitir Novo Recibo</CardTitle>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setReciboSelecionadoId("rascunho")}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Rascunho #{proximoNumero}
                    </Button>
                  </div>
                  <CardDescription>
                    A pré-visualização ao lado atualiza em tempo real enquanto
                    você digita.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleEmitirRecibo} className="space-y-3.5">
                    <div className="space-y-1">
                      <Label>Favorecido / Recebedor</Label>
                      <Input
                        placeholder="Nome completo ou razão social"
                        value={formRecibo.pagador_recebedor}
                        onChange={(e) => {
                          setReciboSelecionadoId("rascunho");
                          setFormRecibo({
                            ...formRecibo,
                            pagador_recebedor: e.target.value,
                          });
                        }}
                        required
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Valor (R$)</Label>
                        <Input
                          placeholder="1.850,00"
                          value={formRecibo.valor}
                          onChange={(e) => {
                            setReciboSelecionadoId("rascunho");
                            setFormRecibo({
                              ...formRecibo,
                              valor: e.target.value,
                            });
                          }}
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Data de emissão</Label>
                        <Input
                          type="date"
                          value={formRecibo.data_emissao}
                          onChange={(e) => {
                            setReciboSelecionadoId("rascunho");
                            setFormRecibo({
                              ...formRecibo,
                              data_emissao: e.target.value,
                            });
                          }}
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label>Forma de pagamento</Label>
                      <Input
                        placeholder="Ex.: PIX / Transferência Bancária / Dinheiro"
                        value={formRecibo.forma_pagamento}
                        onChange={(e) => {
                          setReciboSelecionadoId("rascunho");
                          setFormRecibo({
                            ...formRecibo,
                            forma_pagamento: e.target.value,
                          });
                        }}
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <Label>Referente a</Label>
                      <textarea
                        rows={3}
                        value={formRecibo.referente_a}
                        onChange={(e) => {
                          setReciboSelecionadoId("rascunho");
                          setFormRecibo({
                            ...formRecibo,
                            referente_a: e.target.value,
                          });
                        }}
                        className="w-full rounded-xl border border-input bg-card p-2.5 text-sm outline-none focus:border-primary"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <Label>Observação adicional (opcional)</Label>
                      <Input
                        placeholder="Ex.: Quitação integral da parcela"
                        value={formRecibo.observacao}
                        onChange={(e) => {
                          setReciboSelecionadoId("rascunho");
                          setFormRecibo({
                            ...formRecibo,
                            observacao: e.target.value,
                          });
                        }}
                      />
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button type="submit" className="flex-1">
                        Registrar Recibo #{proximoNumero}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={imprimirDocumentoAtual}
                      >
                        <Printer className="h-4 w-4" />
                        Salvar PDF
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Histórico de Recibos Emitidos</CardTitle>
                <CardDescription>
                  Clique em um recibo para abrir na folha A4 ao lado.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {recibosEmpresa.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    Nenhum recibo emitido para esta empresa ainda.
                  </p>
                ) : (
                  recibosEmpresa.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setReciboSelecionadoId(r.id)}
                      className={cn(
                        "flex cursor-pointer items-center justify-between rounded-2xl border p-3 text-sm transition-colors",
                        reciboSelecionadoId === r.id
                          ? "border-primary bg-surface-sage/70"
                          : "border-border/70 hover:bg-muted/40"
                      )}
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="gold">Nº {r.numero}</Badge>
                          <span className="truncate font-semibold">
                            {r.pagador_recebedor}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {formatarDataBR(r.data_emissao)} · {r.forma_pagamento}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-primary tabular-nums">
                          {formatarMoeda(r.valor_centavos)}
                        </span>
                        {podeEditar && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              handleArquivarRecibo(r);
                            }}
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* FOLHA A4 DE PRÉ-VISUALIZAÇÃO DO RECIBO */}
          <div className="lg:col-span-7">
            <div className="print-sheet rounded-3xl border border-[#dfd9cc] bg-white p-8 text-[#142019] shadow-float sm:p-11">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#175438] pb-6">
                <div className="space-y-1">
                  <LaborLogo variant="horizontal" />
                  <p className="text-xs text-[#5c6860]">
                    Gestão Empresarial, Financeira e Recursos Humanos
                  </p>
                </div>

                <div className="text-right">
                  <span className="inline-block rounded-full bg-[#f6eedc] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4c3b1a]">
                    Recibo Nº {String(reciboEmPrevia.numero).padStart(4, "0")}
                  </span>
                  <p className="mt-2 font-display text-3xl font-extrabold text-[#175438] tabular-nums">
                    {formatarMoeda(reciboEmPrevia.valor_centavos)}
                  </p>
                </div>
              </div>

              <div className="mt-8 space-y-5 text-sm leading-relaxed">
                <div className="rounded-2xl bg-[#faf8f4] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5c6860]">
                    Empresa Pagadora / Vinculada
                  </p>
                  <p className="mt-0.5 font-display text-base font-bold">
                    {empresaAtual?.nome ?? reciboEmPrevia.empresa_nome}
                  </p>
                  {empresaAtual && (
                    <p className="text-xs text-[#5c6860] tabular-nums">
                      CNPJ/CPF: {formatarDocumento(empresaAtual.documento)} ·{" "}
                      {empresaAtual.endereco}
                    </p>
                  )}
                </div>

                <p className="text-base leading-7">
                  Recebi(emos) de{" "}
                  <strong>
                    {empresaAtual?.nome ?? reciboEmPrevia.empresa_nome}
                  </strong>{" "}
                  a importância de{" "}
                  <strong className="text-[#175438]">
                    {formatarMoeda(reciboEmPrevia.valor_centavos)}
                  </strong>
                  , paga por meio de{" "}
                  <strong>{reciboEmPrevia.forma_pagamento}</strong>, referente a:{" "}
                  <span className="underline decoration-[#c8a968] decoration-2 underline-offset-4">
                    {reciboEmPrevia.referente_a}
                  </span>
                  .
                </p>

                {reciboEmPrevia.observacao && (
                  <p className="rounded-xl border border-[#e5e0d5] px-4 py-2.5 text-xs text-[#5c6860]">
                    <strong>Observação:</strong> {reciboEmPrevia.observacao}
                  </p>
                )}

                <p className="pt-2 text-xs text-[#5c6860]">
                  Por ser expressão da verdade, firmo(amos) o presente recibo
                  dando plena e geral quitação pelo valor descrito.
                </p>
              </div>

              <div className="mt-12 grid gap-8 pt-6 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#5c6860] tabular-nums">
                    Data de emissão: {formatarDataBR(reciboEmPrevia.data_emissao)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#5c6860]">
                    Documento gerado pelo Sistema Labor Consultoria
                  </p>
                </div>

                <div className="border-t border-[#142019]/50 pt-2 text-center">
                  <p className="font-display text-sm font-bold">
                    {reciboEmPrevia.pagador_recebedor}
                  </p>
                  <p className="text-[11px] text-[#5c6860]">
                    Assinatura do Favorecido / Recebedor
                  </p>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* ABA 2: RELATÓRIO FINAL EXECUTIVO DO PERÍODO (A4 + EXPORTAÇÃO EXCEL) */}
        <TabsContent value="relatorio" className="space-y-6">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-5 shadow-soft">
            <div>
              <h2 className="font-display text-lg font-extrabold">
                Pré-visualização do Relatório Final —{" "}
                {formatarCompetenciaExtenso(competencia)}
              </h2>
              <p className="text-xs text-muted-foreground">
                Consolida Entradas, Saídas por categoria, Sobras, Saldos
                Bancários e DRE resumida para entregar ao proprietário.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={exportarPacoteExcelMensal}>
                <FileSpreadsheet className="h-4 w-4" />
                Exportar Excel (.csv)
              </Button>
              <Button onClick={imprimirDocumentoAtual}>
                <Download className="h-4 w-4" />
                Imprimir / Salvar PDF A4
              </Button>
            </div>
          </div>

          {/* FOLHA A4 DO RELATÓRIO FINAL EXECUTIVO */}
          <div className="print-sheet mx-auto max-w-4xl rounded-3xl border border-[#dfd9cc] bg-white p-8 text-[#142019] shadow-float sm:p-12">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#175438] pb-6">
              <div>
                <LaborLogo variant="horizontal" />
                <p className="mt-1 text-xs font-semibold text-[#5c6860]">
                  Consultoria Empresarial — Hilton José de Oliveira
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c8862b]">
                  Relatório Executivo de Fechamento
                </p>
                <p className="font-display text-2xl font-extrabold text-[#142019]">
                  {formatarCompetenciaExtenso(competencia)}
                </p>
              </div>
            </div>

            {empresaAtual && (
              <div className="mt-6 grid gap-4 rounded-2xl bg-[#faf8f4] p-4 text-xs sm:grid-cols-3">
                <div>
                  <span className="font-bold uppercase text-[#5c6860]">
                    Empresa Cliente
                  </span>
                  <p className="mt-0.5 text-sm font-bold">{empresaAtual.nome}</p>
                </div>
                <div>
                  <span className="font-bold uppercase text-[#5c6860]">
                    Proprietário
                  </span>
                  <p className="mt-0.5 text-sm font-medium">
                    {empresaAtual.proprietario}
                  </p>
                </div>
                <div>
                  <span className="font-bold uppercase text-[#5c6860]">
                    Documento
                  </span>
                  <p className="mt-0.5 font-mono text-sm tabular-nums">
                    {formatarDocumento(empresaAtual.documento)}
                  </p>
                </div>
              </div>
            )}

            {/* Resumo Finalizando o Período */}
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#e5e0d5] p-4">
                <p className="text-[11px] font-bold uppercase text-[#5c6860]">
                  Total de Entradas
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-[#1f7a52] tabular-nums">
                  {formatarMoeda(resumoRelatorio.totalEntradasCentavos)}
                </p>
              </div>
              <div className="rounded-2xl border border-[#e5e0d5] p-4">
                <p className="text-[11px] font-bold uppercase text-[#5c6860]">
                  Total de Saídas
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-[#142019] tabular-nums">
                  {formatarMoeda(resumoRelatorio.totalSaidasCentavos)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#0f3323] p-4 text-white">
                <p className="text-[11px] font-bold uppercase text-[#dfc282]">
                  Sobras do Período
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                  {formatarMoeda(resumoRelatorio.sobrasCentavos)}
                </p>
              </div>
            </div>

            {/* Duas colunas: Saídas por categoria + Saldos Bancários */}
            <div className="mt-8 grid gap-8 sm:grid-cols-2">
              <div>
                <h3 className="border-b border-[#e5e0d5] pb-2 font-display text-sm font-extrabold uppercase tracking-[0.08em] text-[#175438]">
                  Composição das Saídas no Mês
                </h3>
                <div className="mt-3 space-y-2 text-xs">
                  {resumoRelatorio.saidasPorCategoria.map((sc) => (
                    <div
                      key={sc.categoriaId}
                      className="flex justify-between border-b border-[#f0ece2] pb-1.5"
                    >
                      <span>{sc.nome}</span>
                      <span className="font-bold tabular-nums">
                        {formatarMoeda(sc.valorCentavos)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="border-b border-[#e5e0d5] pb-2 font-display text-sm font-extrabold uppercase tracking-[0.08em] text-[#175438]">
                  Posição das Contas Bancárias
                </h3>
                <div className="mt-3 space-y-2 text-xs">
                  {resumoRelatorio.contasSaldos.map((cs) => (
                    <div
                      key={cs.conta.id}
                      className="flex justify-between border-b border-[#f0ece2] pb-1.5"
                    >
                      <span>
                        {cs.conta.nome} ({cs.conta.banco})
                      </span>
                      <span className="font-bold text-[#175438] tabular-nums">
                        {formatarMoeda(cs.saldoFinalCentavos)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Síntese DRE */}
            <div className="mt-8">
              <h3 className="border-b border-[#e5e0d5] pb-2 font-display text-sm font-extrabold uppercase tracking-[0.08em] text-[#175438]">
                Síntese da DRE ({formatarCompetenciaCurta(competencia)})
              </h3>
              <table className="mt-3 w-full text-xs">
                <tbody className="divide-y divide-[#f0ece2]">
                  {dreMes.linhas
                    .filter((l) =>
                      ["01", "04", "06", "08", "15"].includes(l.codigo)
                    )
                    .map((l) => (
                      <tr
                        key={l.codigo}
                        className={cn(
                          l.codigo === "15" && "bg-[#faf8f4] font-extrabold"
                        )}
                      >
                        <td className="py-2">{l.titulo}</td>
                        <td className="py-2 text-right font-bold tabular-nums">
                          {formatarMoeda(l.acumuladoCentavos)}
                        </td>
                        <td className="w-20 py-2 text-right text-[#5c6860] tabular-nums">
                          {l.margemSobRobPct !== null
                            ? `${l.margemSobRobPct.toFixed(1)}%`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="mt-10 flex items-center justify-between border-t border-[#e5e0d5] pt-4 text-[11px] text-[#5c6860]">
              <span>Labor Consultoria e Recrutação · Fechamento Oficial</span>
              <span>Valores auditados em centavos exatos</span>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
