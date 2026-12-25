"use client";

import * as React from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Archive,
  Paperclip,
  Download,
  ArrowUpRight,
  Calendar,
  FileSignature,
  Plus,
  RotateCcw,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  arquivarContratoAction,
  atualizarContratoAction,
  alterarVigenciaContratoAction,
  anexarContratoAction,
  excluirContratoArquivadoAction,
  criarContratoAction,
} from "@/app/(app)/empresas/actions";
import {
  type MetricItem,
} from "@/components/home/animated-metrics-strip";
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
  formatarDataBR,
  progressoVigencia,
  dataVigenciaValida,
  resumirRecebimentosContrato,
} from "@/lib/contracts";
import { formatarMoeda, parseMoedaInput } from "@/lib/money";
import {
  contratoSchema,
  type ContratoFormInput,
} from "@/lib/validators/empresas";
import type {
  ContratoComEmpresa,
  LancamentoComRelacoes,
  EmpresaComRelacoes,
  StatusContrato,
  TipoConsultoria,
} from "@/types/database";

interface ContratosClientProps {
  contratosIniciais: ContratoComEmpresa[];
  lancamentos: LancamentoComRelacoes[];
  empresas: EmpresaComRelacoes[];
  tiposConsultoria: TipoConsultoria[];
  podeEditar: boolean;
}

type FiltroContrato = "todos" | "radar" | "ativos" | "historico" | "arquivados";

export function ContratosClient({
  contratosIniciais,
  lancamentos,
  empresas,
  tiposConsultoria,
  podeEditar,
}: ContratosClientProps) {
  const [contratos, setContratos] =
    React.useState<ContratoComEmpresa[]>(contratosIniciais);
  const [filtro, setFiltro] = React.useState<FiltroContrato>("todos");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [salvando, setSalvando] = React.useState(false);
  const [editando, setEditando] = React.useState<ContratoComEmpresa | null>(null);
  const [excluindo, setExcluindo] = React.useState<ContratoComEmpresa | null>(null);
  const [vigenciaContrato, setVigenciaContrato] = React.useState<ContratoComEmpresa | null>(null);
  const [novaDataFim, setNovaDataFim] = React.useState("");
  const [anexando, setAnexando] = React.useState<string | null>(null);
  const arquivoInput = React.useRef<HTMLInputElement>(null);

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
      empresa_id: empresas[0]?.id ?? "",
      tipo_consultoria_id: tiposConsultoria[0]?.id ?? null,
      data_inicio: datasPadrao.inicio,
      data_fim: datasPadrao.fim,
      valor: "",
      status: "ativo",
      observacao: "",
      obrigacoes: "",
    },
  });

  const empresaSelecionada = useWatch({
    control: form.control,
    name: "empresa_id",
  });
  const tipoSelecionado = useWatch({
    control: form.control,
    name: "tipo_consultoria_id",
  });
  const statusSelecionado = useWatch({
    control: form.control,
    name: "status",
  });

  const naoArquivados = React.useMemo(
    () => contratos.filter((c) => c.arquivado_em === null),
    [contratos]
  );

  const arquivados = contratos.filter((c) => c.arquivado_em !== null);
  const ativos = naoArquivados.filter((c) => c.status === "ativo");
  const emRadar = ativos.filter((c) => {
    const a = classificarAlertaContrato(c.status, c.data_fim);
    return a === "vencido" || a === "critico" || a === "atencao";
  });
  const valorAtivosCentavos = ativos.reduce(
    (acc, c) => acc + c.valor_centavos,
    0
  );

  const metricas: MetricItem[] = [
    {
      label: "Contratos ativos",
      valor: String(ativos.length).padStart(2, "0"),
      nota: "Vigências em andamento",
    },
    {
      label: "Em radar (30 dias)",
      valor: String(emRadar.length).padStart(2, "0"),
      nota: "Próximos do vencimento ou vencidos",
      destaque: true,
    },
    {
      label: "Carteira ativa",
      valor: formatarMoeda(valorAtivosCentavos),
      nota: "Soma dos contratos vigentes",
    },
    {
      label: "Total histórico",
      valor: String(naoArquivados.length).padStart(2, "0"),
      nota: "Incluindo renovados e encerrados",
    },
  ];

  const filtrados = React.useMemo(() => {
    if (filtro === "arquivados") return contratos.filter((c) => c.arquivado_em !== null);
    return naoArquivados.filter((c) => {
      if (filtro === "ativos") return c.status === "ativo";
      if (filtro === "historico") return c.status !== "ativo";
      if (filtro === "radar") {
        const a = classificarAlertaContrato(c.status, c.data_fim);
        return a === "vencido" || a === "critico" || a === "atencao";
      }
      return true;
    });
  }, [naoArquivados, contratos, filtro]);

  async function onSubmit(values: ContratoFormInput) {
    setSalvando(true);
    const res = editando ? await atualizarContratoAction(editando.id, values) : await criarContratoAction(values);
    setSalvando(false);

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    if (editando) {
      setContratos((prev) => prev.map((c) => c.id === editando.id ? { ...c,
        tipo_consultoria_id: values.tipo_consultoria_id ?? null,
        tipo_consultoria_nome: tiposConsultoria.find((t) => t.id === values.tipo_consultoria_id)?.nome ?? null,
        data_inicio: values.data_inicio, data_fim: values.data_fim,
        valor_centavos: parseMoedaInput(values.valor) ?? 0, status: values.status ?? "ativo",
        observacao: values.observacao || null, obrigacoes: values.obrigacoes || null,
      } : c));
    } else {
      const agora = new Date().toISOString();
      const novo: ContratoComEmpresa = {
        id: res.id ?? `ctr-local-${crypto.randomUUID()}`,
        empresa_id: values.empresa_id,
        empresa_nome:
          empresas.find((e) => e.id === values.empresa_id)?.nome ?? "Empresa",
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
        obrigacoes: values.obrigacoes ?? null,
        criado_em: agora,
        atualizado_em: agora,
        arquivado_em: null,
      };
      setContratos((prev) => [novo, ...prev]);
    }

    toast.success(res.message);
    form.reset();
    setEditando(null);
    setDialogOpen(false);
  }

  async function handleArquivar(c: ContratoComEmpresa) {
    const vaiArquivar = c.arquivado_em === null;
    const res = await arquivarContratoAction(c.id, c.empresa_id, vaiArquivar);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    const novoArquivado = vaiArquivar ? new Date().toISOString() : null;
    {
      setContratos((prev) =>
        prev.map((item) =>
          item.id === c.id ? { ...item, arquivado_em: novoArquivado } : item
        )
      );
    }

    if (vaiArquivar) {
      toast.success("Contrato arquivado.", {
        action: {
          label: "Desfazer",
          onClick: async () => {
            const undo = await arquivarContratoAction(c.id, c.empresa_id, false);
            if (undo.ok) {
              {
                setContratos((prev) =>
                  prev.map((item) =>
                    item.id === c.id ? { ...item, arquivado_em: null } : item
                  )
                );
              }
              toast.success("Contrato restaurado.");
            }
          },
        },
      });
    } else {
      toast.success("Contrato restaurado.");
    }
  }

  return (
    <div className="space-y-10 pt-2 pb-10">
      {/* Cabeçalho */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Fase 2 · Vigências e Renovações
          </p>
          <h1 className="font-display display-tight text-4xl font-extrabold text-foreground sm:text-5xl">
            Contratos.
          </h1>
          <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
            Acompanhe datas finais, alertas de vencimento e o histórico de
            renovações de cada empresa.
          </p>
        </div>

        {podeEditar && (
          <Button
            onClick={() => { setEditando(null); form.reset(); setDialogOpen(true); }}
            disabled={empresas.length === 0}
          >
            <Plus className="h-4 w-4" />
            Novo contrato
          </Button>
        )}
      </div>

      {/* Métricas abertas */}
      <section aria-label="Indicadores de contratos" className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricas.map((item) => <div key={item.label}
          className="min-w-0 rounded-2xl border border-border bg-card p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{item.label}</p>
          <p className="font-display mt-3 break-words text-2xl font-extrabold tabular-nums">{item.valor}</p>
          <p className="mt-2 text-xs text-muted-foreground">{item.nota}</p>
        </div>)}
      </section>

      {/* Filtros em pílulas */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "todos", label: "Todos" },
            { id: "radar", label: `Em radar (${emRadar.length})` },
            { id: "ativos", label: "Ativos" },
            { id: "historico", label: "Renovados e encerrados" },
            { id: "arquivados", label: `Arquivados (${arquivados.length})` },
          ] as { id: FiltroContrato; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFiltro(item.id)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              filtro === item.id
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-secondary/80 text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Lista de contratos */}
      {filtrados.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <FileSignature className="h-8 w-8 text-muted-foreground/60" />
          <p className="font-display mt-3 text-lg font-bold">
            Nenhum contrato neste filtro
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Troque o filtro acima ou registre um novo contrato.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtrados.map((c) => {
            const alerta = classificarAlertaContrato(c.status, c.data_fim);
            const dias = diasParaVencimento(c.data_fim);
            const pct = progressoVigencia(c.data_inicio, c.data_fim);
            const recebimentos = resumirRecebimentosContrato(c.id, lancamentos);

            return (
              <div
                key={c.id}
                className="rounded-2xl border border-border/80 bg-card p-5 shadow-soft transition-colors hover:border-primary/30"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/empresas/${c.empresa_id}`}
                        className="font-display inline-flex items-center gap-1 text-base font-extrabold text-foreground hover:text-primary"
                      >
                        <span>{c.empresa_nome}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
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

                    <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{c.tipo_consultoria_nome ?? "Consultoria"}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatarDataBR(c.data_inicio)} até{" "}
                        {formatarDataBR(c.data_fim)}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <p className="font-display text-xl font-extrabold text-primary tabular-nums">
                      {formatarMoeda(c.valor_centavos)}
                    </p>
                    {podeEditar && !c.arquivado_em && (
                      <Button variant="outline" size="sm" onClick={() => {
                        setAnexando(c.id); arquivoInput.current?.click();
                      }}><Paperclip className="h-4 w-4" /> Anexar PDF</Button>
                    )}
                    {podeEditar && !c.arquivado_em && (
                      <Button variant="outline" size="sm" onClick={() => {
                        setVigenciaContrato(c); setNovaDataFim(c.data_fim);
                      }}><Calendar className="h-4 w-4" /> Alterar vigência</Button>
                    )}
                    {podeEditar && !c.arquivado_em && (
                      <Button variant="ghost" size="icon" aria-label="Editar contrato" onClick={() => {
                        setEditando(c);
                        form.reset({ empresa_id: c.empresa_id, tipo_consultoria_id: c.tipo_consultoria_id,
                          data_inicio: c.data_inicio, data_fim: c.data_fim,
                          valor: (c.valor_centavos / 100).toFixed(2).replace(".", ","),
                          status: c.status, observacao: c.observacao ?? "", obrigacoes: c.obrigacoes ?? "" });
                        setDialogOpen(true);
                      }}><Pencil className="h-4 w-4" /></Button>
                    )}
                    {podeEditar && c.arquivado_em && (
                      <Button variant="ghost" size="icon" aria-label="Excluir contrato arquivado"
                        onClick={() => setExcluindo(c)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    )}
                    {podeEditar && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleArquivar(c)}
                        aria-label={c.arquivado_em ? "Restaurar contrato" : "Arquivar contrato"}
                      >
                        {c.arquivado_em ? (
                          <RotateCcw className="h-3.5 w-3.5" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>

                {c.status === "ativo" && (
                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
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

                <div className="mt-4 grid gap-3 rounded-xl bg-secondary/40 p-3 text-sm sm:grid-cols-2">
                  <div><p className="text-xs text-muted-foreground">Recebido em lançamentos vinculados</p>
                    <p className="font-bold text-primary">{formatarMoeda(recebimentos.recebido)}</p></div>
                  <div><p className="text-xs text-muted-foreground">A receber em lançamentos vinculados</p>
                    <p className="font-bold">{formatarMoeda(recebimentos.aReceber)}</p></div>
                </div>
                {c.arquivo_url && <a href={c.arquivo_url} download={`contrato-${c.id}.pdf`}
                  className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  <Download className="h-4 w-4" /> Baixar contrato anexado
                </a>}
                {c.obrigacoes && <p className="mt-3 whitespace-pre-wrap text-sm"><strong>Obrigações</strong><br />{c.obrigacoes}</p>}
                {c.observacao && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    <strong>Observações</strong><br />{c.observacao}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <input ref={arquivoInput} type="file" accept="application/pdf,.pdf" className="hidden" onChange={async (event) => {
        const file = event.target.files?.[0]; event.target.value = "";
        if (!file || !anexando) return;
        if (!file.name.toLowerCase().endsWith(".pdf") || file.size > 900 * 1024) {
          toast.error("Selecione um PDF de até 900 KB."); return;
        }
        if (contratos.find((c) => c.id === anexando)?.arquivo_url && !window.confirm("Substituir o PDF já anexado?")) return;
        const id = anexando;
        const formData = new FormData(); formData.set("arquivo", file);
        const loading = toast.loading("Enviando contrato...");
        try {
          const res = await anexarContratoAction(id, formData);
          if (!res.ok || !res.url) { toast.error(res.message, { id: loading }); return; }
          setContratos((prev) => prev.map((c) => c.id === id ? { ...c, arquivo_url: res.url! } : c));
          toast.success("Contrato anexado.", { id: loading });
        } catch { toast.error("Falha ao anexar o contrato.", { id: loading }); }
      }} />
      <Dialog open={!!vigenciaContrato} onOpenChange={(open) => { if (!open && !salvando) setVigenciaContrato(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Alterar vigência</DialogTitle>
            <DialogDescription>{vigenciaContrato?.empresa_nome} · Término atual em {formatarDataBR(vigenciaContrato?.data_fim ?? "")}</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={async (event) => {
            event.preventDefault();
            if (!vigenciaContrato || !dataVigenciaValida(novaDataFim, vigenciaContrato.data_inicio)) {
              toast.error("Informe uma data válida a partir do início do contrato."); return;
            }
            setSalvando(true);
            const res = await alterarVigenciaContratoAction(vigenciaContrato.id, novaDataFim)
              .catch(() => ({ ok: false, message: "Não foi possível alterar a vigência." }));
            setSalvando(false);
            if (!res.ok) { toast.error(res.message); return; }
            setContratos((prev) => prev.map((c) => c.id === vigenciaContrato.id ? { ...c, data_fim: novaDataFim } : c));
            setVigenciaContrato(null); toast.success(res.message);
          }}>
            <div className="space-y-1.5"><Label htmlFor="nova-data-fim">Nova data de término</Label>
              <Input id="nova-data-fim" type="date" min={vigenciaContrato?.data_inicio}
                value={novaDataFim} onChange={(e) => setNovaDataFim(e.target.value)} required />
            </div>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setVigenciaContrato(null)}>Cancelar</Button>
              <Button type="submit" disabled={salvando || novaDataFim === vigenciaContrato?.data_fim}>
                {salvando ? "Salvando..." : "Confirmar alteração"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={!!excluindo} onOpenChange={(open) => { if (!open) setExcluindo(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Excluir contrato definitivamente?</DialogTitle>
            <DialogDescription>O contrato de {excluindo?.empresa_nome} será excluído. Contratos com lançamentos vinculados serão preservados.</DialogDescription>
          </DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setExcluindo(null)}>Cancelar</Button>
            <Button variant="destructive" disabled={salvando} onClick={async () => {
              if (!excluindo) return;
              setSalvando(true);
              const res = await excluirContratoArquivadoAction(excluindo.id);
              setSalvando(false);
              if (!res.ok) { toast.error(res.message); return; }
              setContratos((prev) => prev.filter((c) => c.id !== excluindo.id));
              setExcluindo(null); toast.success(res.message);
            }}>Excluir definitivamente</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Modal Novo Contrato */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditando(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar contrato" : "Registrar novo contrato"}</DialogTitle>
            <DialogDescription>
              Vincule o contrato a uma empresa atendida pela Labor.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="ctr-empresa">Empresa</Label>
              <Select
                disabled={!!editando}
                value={empresaSelecionada}
                onValueChange={(v) => form.setValue("empresa_id", v)}
              >
                <SelectTrigger id="ctr-empresa">
                  <SelectValue placeholder="Selecione a empresa" />
                </SelectTrigger>
                <SelectContent>
                  {empresas
                    .filter((e) => e.arquivado_em === null)
                    .map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.nome}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {form.formState.errors.empresa_id && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.empresa_id.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ctr-inicio-global">Data de início</Label>
                <Input
                  id="ctr-inicio-global"
                  type="date"
                  {...form.register("data_inicio")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ctr-fim-global">Data final</Label>
                <Input
                  id="ctr-fim-global"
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
                <Label htmlFor="ctr-valor-global">Valor contratado (R$)</Label>
                <Input
                  id="ctr-valor-global"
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
                <Label htmlFor="ctr-status-global">Status</Label>
                <Select
                  value={statusSelecionado ?? "ativo"}
                  onValueChange={(v) =>
                    form.setValue("status", v as StatusContrato)
                  }
                >
                  <SelectTrigger id="ctr-status-global">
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
              <Label htmlFor="ctr-tipo-global">Tipo de consultoria</Label>
              <Select
                value={tipoSelecionado ?? "nenhum"}
                onValueChange={(v) =>
                  form.setValue(
                    "tipo_consultoria_id",
                    v === "nenhum" ? null : v
                  )
                }
              >
                <SelectTrigger id="ctr-tipo-global">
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
              <Label htmlFor="ctr-obs-global">Observação (opcional)</Label>
              <Input
                id="ctr-obs-global"
                placeholder="Detalhes da vigência ou renovação"
                {...form.register("observacao")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ctr-obrigacoes">Obrigações</Label>
              <textarea id="ctr-obrigacoes" className="min-h-24 w-full rounded-xl border border-input bg-card p-3 text-sm"
                placeholder="Entregas, responsabilidades e prazos" {...form.register("obrigacoes")} />
              {form.formState.errors.obrigacoes && <p className="text-xs text-destructive">{form.formState.errors.obrigacoes.message}</p>}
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
                {salvando ? "Salvando..." : editando ? "Atualizar contrato" : "Salvar contrato"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
