"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  Building2,
  Calculator,
  Clock,
  FileCheck2,
  Plus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  arquivarColaboradorAction,
  criarColaboradorAction,
  registrarPontoAction,
} from "@/app/(app)/rh/actions";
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
import { formatarDataBR } from "@/lib/contracts";
import { centavosParaReais, formatarMoeda, parseMoedaInput } from "@/lib/money";
import {
  calcularDecimoTerceiro,
  calcularFerias,
  calcularMinutosTrabalhadosDia,
  formatarMinutosComoHoras,
  resumirFolhaPonto,
} from "@/lib/rh";
import type {
  ColaboradorComEmpresa,
  EmpresaComRelacoes,
  RegistroPonto,
  StatusColaborador,
} from "@/types/database";

interface RhClientProps {
  empresas: EmpresaComRelacoes[];
  colaboradoresIniciais: ColaboradorComEmpresa[];
  pontosIniciais: RegistroPonto[];
  empresaInicialId?: string;
  abaInicial?: string;
  podeEditar: boolean;
  isDevPreview: boolean;
}

export function RhClient({
  empresas,
  colaboradoresIniciais,
  pontosIniciais,
  empresaInicialId,
  abaInicial,
  podeEditar,
  isDevPreview,
}: RhClientProps) {
  const [empresaId, setEmpresaId] = React.useState<string>(() => {
    if (empresaInicialId && empresas.some((e) => e.id === empresaInicialId)) {
      return empresaInicialId;
    }
    return empresas[0]?.id ?? "";
  });

  const [colaboradores, setColaboradores] = React.useState<
    ColaboradorComEmpresa[]
  >(colaboradoresIniciais);
  const [pontos, setPontos] = React.useState<RegistroPonto[]>(pontosIniciais);

  const colaboradoresEmpresa = React.useMemo(
    () =>
      colaboradores.filter(
        (c) => c.empresa_id === empresaId && c.arquivado_em === null
      ),
    [colaboradores, empresaId]
  );

  const [colabSelecionadoId, setColabSelecionadoId] = React.useState<string>(
    () => colaboradoresIniciais[0]?.id ?? ""
  );

  const colabAtivo = React.useMemo(() => {
    const daEmpresa = colaboradoresEmpresa.find(
      (c) => c.id === colabSelecionadoId
    );
    return daEmpresa ?? colaboradoresEmpresa[0] ?? null;
  }, [colaboradoresEmpresa, colabSelecionadoId]);

  const pontosColaborador = React.useMemo(
    () =>
      colabAtivo
        ? pontos
            .filter(
              (p) =>
                p.colaborador_id === colabAtivo.id && p.arquivado_em === null
            )
            .sort((a, b) => b.data.localeCompare(a.data))
        : [],
    [pontos, colabAtivo]
  );

  const resumoPonto = React.useMemo(
    () => resumirFolhaPonto(pontosColaborador),
    [pontosColaborador]
  );

  // Modal Novo Colaborador
  const [modalColabAberto, setModalColabAberto] = React.useState(false);
  const [novoColab, setNovoColab] = React.useState({
    nome: "",
    cargo: "",
    documento: "",
    salario_base: "",
    data_admissao: "2026-01-10",
    status: "ativo" as StatusColaborador,
  });

  // Form Novo Ponto
  const [novoPonto, setNovoPonto] = React.useState({
    data: "2026-12-16",
    entrada: "08:00",
    intervalo_inicio: "12:00",
    intervalo_fim: "13:00",
    saida: "18:00",
    faltou: false,
    justificada: false,
    observacao: "",
  });

  // Parâmetros do Simulador 13º e Férias
  const [meses13, setMeses13] = React.useState(12);
  const [mediaVariaveisStr, setMediaVariaveisStr] = React.useState("0,00");
  const [faltasFerias, setFaltasFerias] = React.useState(0);
  const [venderAbono, setVenderAbono] = React.useState(false);

  const salarioBaseSimulador = colabAtivo?.salario_base_centavos ?? 300000;
  const mediaVariaveisCentavos = parseMoedaInput(mediaVariaveisStr) ?? 0;

  const resultado13 = React.useMemo(
    () =>
      calcularDecimoTerceiro({
        salarioBaseCentavos: salarioBaseSimulador,
        mesesTrabalhados: meses13,
        mediaVariaveisCentavos,
      }),
    [salarioBaseSimulador, meses13, mediaVariaveisCentavos]
  );

  const resultadoFerias = React.useMemo(
    () =>
      calcularFerias({
        salarioBaseCentavos: salarioBaseSimulador,
        faltasInjustificadasPeriodo:
          faltasFerias + resumoPonto.faltasInjustificadas,
        mediaVariaveisCentavos,
        venderUmTercoAbono: venderAbono,
      }),
    [
      salarioBaseSimulador,
      faltasFerias,
      resumoPonto.faltasInjustificadas,
      mediaVariaveisCentavos,
      venderAbono,
    ]
  );

  const empresaAtual = empresas.find((e) => e.id === empresaId) ?? null;
  const massaSalarialCentavos = colaboradoresEmpresa
    .filter((c) => c.status === "ativo")
    .reduce((acc, c) => acc + c.salario_base_centavos, 0);

  async function salvarColaborador(e: React.FormEvent) {
    e.preventDefault();
    if (!empresaId) return;

    const res = await criarColaboradorAction({
      empresa_id: empresaId,
      ...novoColab,
    });

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    if (isDevPreview) {
      const agora = new Date().toISOString();
      const criado: ColaboradorComEmpresa = {
        id: res.id ?? `colab-${crypto.randomUUID()}`,
        empresa_id: empresaId,
        empresa_nome: empresaAtual?.nome ?? "Empresa",
        nome: novoColab.nome,
        cargo: novoColab.cargo,
        documento: novoColab.documento || null,
        salario_base_centavos: parseMoedaInput(novoColab.salario_base) ?? 0,
        data_admissao: novoColab.data_admissao,
        data_demissao: null,
        status: novoColab.status,
        criado_em: agora,
        atualizado_em: agora,
        arquivado_em: null,
      };
      setColaboradores((prev) => [...prev, criado]);
      setColabSelecionadoId(criado.id);
    }

    toast.success(res.message);
    setNovoColab({
      nome: "",
      cargo: "",
      documento: "",
      salario_base: "",
      data_admissao: "2026-01-10",
      status: "ativo",
    });
    setModalColabAberto(false);
  }

  async function arquivarColaborador(c: ColaboradorComEmpresa) {
    const res = await arquivarColaboradorAction(c.id, true);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    const agora = new Date().toISOString();
    setColaboradores((prev) =>
      prev.map((item) =>
        item.id === c.id ? { ...item, arquivado_em: agora } : item
      )
    );
    toast("Colaborador arquivado.", {
      action: {
        label: "Desfazer",
        onClick: async () => {
          await arquivarColaboradorAction(c.id, false);
          setColaboradores((prev) =>
            prev.map((item) =>
              item.id === c.id ? { ...item, arquivado_em: null } : item
            )
          );
        },
      },
    });
  }

  async function salvarPonto(e: React.FormEvent) {
    e.preventDefault();
    if (!colabAtivo) return;

    const res = await registrarPontoAction({
      colaborador_id: colabAtivo.id,
      ...novoPonto,
    });

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    if (isDevPreview) {
      const agora = new Date().toISOString();
      const criado: RegistroPonto = {
        id: res.id ?? `pt-${crypto.randomUUID()}`,
        colaborador_id: colabAtivo.id,
        data: novoPonto.data,
        entrada: novoPonto.faltou ? null : novoPonto.entrada,
        intervalo_inicio: novoPonto.faltou ? null : novoPonto.intervalo_inicio,
        intervalo_fim: novoPonto.faltou ? null : novoPonto.intervalo_fim,
        saida: novoPonto.faltou ? null : novoPonto.saida,
        faltou: novoPonto.faltou,
        justificada: novoPonto.faltou ? novoPonto.justificada : false,
        observacao: novoPonto.observacao || null,
        criado_em: agora,
        atualizado_em: agora,
        arquivado_em: null,
      };
      setPontos((prev) => [criado, ...prev]);
    }

    toast.success("Registro de ponto salvo.");
    setNovoPonto((prev) => ({ ...prev, observacao: "" }));
  }

  return (
    <div className="space-y-8 pt-2 pb-12">
      {/* Cabeçalho */}
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Recursos Humanos · Ponto, 13º e Férias
          </p>
          <h1 className="font-display display-tight text-4xl font-extrabold text-foreground sm:text-5xl">
            Equipe, jornada e cálculos.
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Colaboradores vinculados por empresa cliente, registro diário de
            ponto e memória de cálculo trabalhista para 13º salário e férias.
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

          {podeEditar && (
            <Button onClick={() => setModalColabAberto(true)}>
              <Plus className="h-4 w-4" />
              Novo colaborador
            </Button>
          )}
        </div>
      </div>

      {/* Resumo aberto da empresa */}
      <div className="grid gap-6 border-y border-border/80 py-6 sm:grid-cols-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Colaboradores ativos
          </p>
          <p className="font-display text-3xl font-extrabold tabular-nums">
            {String(
              colaboradoresEmpresa.filter((c) => c.status === "ativo").length
            ).padStart(2, "0")}
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Folha Base Mensal
          </p>
          <p className="font-display text-3xl font-extrabold text-primary tabular-nums">
            {formatarMoeda(massaSalarialCentavos)}
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Provisão Mensal Estimada (13º + Férias 1/3)
          </p>
          <p className="font-display text-3xl font-extrabold text-foreground tabular-nums">
            {formatarMoeda(Math.round((massaSalarialCentavos * 2.3333) / 12))}
          </p>
        </div>
      </div>

      <Tabs
        defaultValue={
          abaInicial === "simulador"
            ? "simulador"
            : abaInicial === "ponto"
              ? "ponto"
              : "colaboradores"
        }
        className="w-full space-y-6"
      >
        <TabsList>
          <TabsTrigger value="colaboradores">
            <Users className="h-4 w-4" />
            Colaboradores ({colaboradoresEmpresa.length})
          </TabsTrigger>
          <TabsTrigger value="ponto">
            <Clock className="h-4 w-4" />
            Controle de Ponto
          </TabsTrigger>
          <TabsTrigger value="simulador">
            <Calculator className="h-4 w-4" />
            Cálculo de 13º e Férias
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: QUADRO DE COLABORADORES */}
        <TabsContent value="colaboradores" className="space-y-4">
          {colaboradoresEmpresa.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Nenhum colaborador cadastrado para esta empresa ainda.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {colaboradoresEmpresa.map((c) => (
                <Card key={c.id}>
                  <CardContent className="space-y-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-lg font-extrabold">
                            {c.nome}
                          </h3>
                          <Badge
                            variant={
                              c.status === "ativo" ? "success" : "secondary"
                            }
                          >
                            {c.status}
                          </Badge>
                        </div>
                        <p className="text-xs font-medium text-muted-foreground">
                          {c.cargo} · Admissão em{" "}
                          {formatarDataBR(c.data_admissao)}
                        </p>
                      </div>
                      <p className="font-display text-lg font-extrabold text-primary tabular-nums">
                        {formatarMoeda(c.salario_base_centavos)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={`/documentos?empresa=${c.empresa_id}&favorecido=${encodeURIComponent(c.nome)}&valor=${encodeURIComponent(centavosParaReais(c.salario_base_centavos).toFixed(2).replace(".", ","))}&referente=${encodeURIComponent(`Pagamento salarial — ${c.cargo}`)}`}
                        >
                          <FileCheck2 className="h-3.5 w-3.5" />
                          Emitir recibo salarial
                        </Link>
                      </Button>

                      {podeEditar && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => arquivarColaborador(c)}
                        >
                          <Archive className="h-3.5 w-3.5" />
                          Arquivar
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ABA 2: CONTROLE DE PONTO */}
        <TabsContent value="ponto" className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle>Colaborador selecionado</CardTitle>
                <CardDescription>
                  Registre entrada, intervalo de almoço, saída ou falta.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <select
                  value={colabAtivo?.id ?? ""}
                  onChange={(e) => setColabSelecionadoId(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm font-medium"
                >
                  {colaboradoresEmpresa.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome} — {c.cargo}
                    </option>
                  ))}
                </select>

                {podeEditar && colabAtivo && (
                  <form onSubmit={salvarPonto} className="space-y-3 pt-2">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Data</Label>
                        <Input
                          type="date"
                          value={novoPonto.data}
                          onChange={(e) =>
                            setNovoPonto({ ...novoPonto, data: e.target.value })
                          }
                          required
                        />
                      </div>

                      <div className="flex items-end gap-4 pb-2">
                        <label className="flex items-center gap-2 text-xs font-semibold">
                          <input
                            type="checkbox"
                            checked={novoPonto.faltou}
                            onChange={(e) =>
                              setNovoPonto({
                                ...novoPonto,
                                faltou: e.target.checked,
                              })
                            }
                          />
                          Faltou no dia
                        </label>
                        {novoPonto.faltou && (
                          <label className="flex items-center gap-1.5 text-xs">
                            <input
                              type="checkbox"
                              checked={novoPonto.justificada}
                              onChange={(e) =>
                                setNovoPonto({
                                  ...novoPonto,
                                  justificada: e.target.checked,
                                })
                              }
                            />
                            Justificada
                          </label>
                        )}
                      </div>
                    </div>

                    {!novoPonto.faltou && (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="space-y-1">
                          <Label className="text-xs">Entrada</Label>
                          <Input
                            type="time"
                            value={novoPonto.entrada}
                            onChange={(e) =>
                              setNovoPonto({
                                ...novoPonto,
                                entrada: e.target.value,
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Saída almoço</Label>
                          <Input
                            type="time"
                            value={novoPonto.intervalo_inicio}
                            onChange={(e) =>
                              setNovoPonto({
                                ...novoPonto,
                                intervalo_inicio: e.target.value,
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Volta almoço</Label>
                          <Input
                            type="time"
                            value={novoPonto.intervalo_fim}
                            onChange={(e) =>
                              setNovoPonto({
                                ...novoPonto,
                                intervalo_fim: e.target.value,
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Saída</Label>
                          <Input
                            type="time"
                            value={novoPonto.saida}
                            onChange={(e) =>
                              setNovoPonto({
                                ...novoPonto,
                                saida: e.target.value,
                              })
                            }
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <Label>Observação (opcional)</Label>
                      <Input
                        placeholder="Ex.: Hora extra autorizada / Atestado médico"
                        value={novoPonto.observacao}
                        onChange={(e) =>
                          setNovoPonto({
                            ...novoPonto,
                            observacao: e.target.value,
                          })
                        }
                      />
                    </div>

                    <Button type="submit" className="w-full">
                      Registrar dia de ponto
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Espelho de Ponto — {colabAtivo?.nome}</CardTitle>
                  <CardDescription>
                    Total trabalhado:{" "}
                    <strong>
                      {formatarMinutosComoHoras(
                        resumoPonto.totalMinutosTrabalhados
                      )}
                    </strong>{" "}
                    · Faltas injustificadas:{" "}
                    <strong>{resumoPonto.faltasInjustificadas}</strong>
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {pontosColaborador.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Nenhum registro de ponto lançado para este colaborador.
                  </p>
                ) : (
                  <div className="divide-y divide-border/60 text-sm">
                    {pontosColaborador.map((pt) => {
                      const mins = calcularMinutosTrabalhadosDia(pt);
                      return (
                        <div
                          key={pt.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-3"
                        >
                          <div>
                            <p className="font-semibold tabular-nums">
                              {formatarDataBR(pt.data)}
                            </p>
                            {pt.observacao && (
                              <p className="text-xs text-muted-foreground">
                                {pt.observacao}
                              </p>
                            )}
                          </div>
                          {pt.faltou ? (
                            <Badge
                              variant={
                                pt.justificada ? "secondary" : "destructive"
                              }
                            >
                              {pt.justificada
                                ? "Falta justificada"
                                : "Falta injustificada"}
                            </Badge>
                          ) : (
                            <div className="flex items-center gap-4 text-xs tabular-nums">
                              <span className="text-muted-foreground">
                                {pt.entrada} — {pt.intervalo_inicio} /{" "}
                                {pt.intervalo_fim} — {pt.saida}
                              </span>
                              <Badge variant="success">
                                {formatarMinutosComoHoras(mins)}
                              </Badge>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ABA 3: SIMULADOR E MEMÓRIA DE CÁLCULO DE 13º E FÉRIAS */}
        <TabsContent value="simulador" className="space-y-6">
          <div className="flex items-start gap-3 rounded-2xl border border-warning/40 bg-gold-soft/70 p-4 text-xs text-accent-foreground">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div>
              <strong>Aviso de conformidade contábil:</strong> Os cálculos
              abaixo aplicam a regra de avos da CLT, Art. 130 (redução de férias
              por faltas injustificadas), terço constitucional e tabela
              progressiva referencial de INSS para planejamento financeiro da
              consultoria. A folha oficial para recolhimento deve sempre passar
              pela conferência final do contador da empresa.
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Parâmetros Base do Colaborador</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1 sm:col-span-2">
                <Label>Colaborador</Label>
                <select
                  value={colabAtivo?.id ?? ""}
                  onChange={(e) => setColabSelecionadoId(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm font-medium"
                >
                  {colaboradoresEmpresa.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome} ({formatarMoeda(c.salario_base_centavos)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>Média mensal de variáveis / HE (R$)</Label>
                <Input
                  value={mediaVariaveisStr}
                  onChange={(e) => setMediaVariaveisStr(e.target.value)}
                  placeholder="0,00"
                />
              </div>
              <div className="space-y-1">
                <Label>Meses trabalhados no ano (13º)</Label>
                <Input
                  type="number"
                  min={1}
                  max={12}
                  value={meses13}
                  onChange={(e) => setMeses13(Number(e.target.value) || 0)}
                />
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Card 13º Salário */}
            <Card>
              <CardHeader>
                <CardTitle>Memória de Cálculo — 13º Salário</CardTitle>
                <CardDescription>
                  Proporção: {resultado13.avosConsiderados}/12 avos sobre{" "}
                  {formatarMoeda(resultado13.remuneracaoBaseCalculoCentavos)}.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between border-b border-border/60 pb-2">
                  <span className="text-muted-foreground">
                    1ª Parcela (Adiantamento 50% sem descontos)
                  </span>
                  <span className="font-bold tabular-nums">
                    {formatarMoeda(resultado13.primeiraParcelaCentavos)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-border/60 pb-2">
                  <span className="text-muted-foreground">
                    Valor Bruto Integral ({resultado13.avosConsiderados}/12)
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatarMoeda(resultado13.brutoIntegralCentavos)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-border/60 pb-2">
                  <span className="text-muted-foreground">
                    (-) INSS Progressivo Estimado
                  </span>
                  <span className="text-destructive tabular-nums">
                    - {formatarMoeda(resultado13.inssEstimadoCentavos)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-border/60 pb-2">
                  <span className="font-medium">
                    2ª Parcela Líquida Estimada (Dezembro)
                  </span>
                  <span className="font-display font-bold text-primary tabular-nums">
                    {formatarMoeda(resultado13.segundaParcelaLiquidaCentavos)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between pt-2">
                  <span className="font-display font-extrabold">
                    Total Líquido (1ª + 2ª Parcelas)
                  </span>
                  <span className="font-display text-2xl font-extrabold text-primary tabular-nums">
                    {formatarMoeda(resultado13.totalLiquidoEstimadoCentavos)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Card Férias + 1/3 */}
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>Memória de Cálculo — Férias + 1/3</CardTitle>
                    <CardDescription>
                      Direito CLT Art. 130:{" "}
                      <strong>{resultadoFerias.diasDireitoClt} dias</strong> (
                      {resultadoFerias.diasGozoEfetivo}d descanso
                      {resultadoFerias.diasAbonoVendidos > 0
                        ? ` + ${resultadoFerias.diasAbonoVendidos}d abono`
                        : ""}
                      ).
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/45 p-3 text-xs">
                  <label className="flex items-center gap-2 font-medium">
                    Faltas injustificadas adicionais:
                    <Input
                      type="number"
                      min={0}
                      max={40}
                      value={faltasFerias}
                      onChange={(e) =>
                        setFaltasFerias(Number(e.target.value) || 0)
                      }
                      className="h-8 w-16 text-center"
                    />
                  </label>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={venderAbono}
                      onChange={(e) => setVenderAbono(e.target.checked)}
                    />
                    Vender 1/3 (Abono Pecuniário)
                  </label>
                </div>

                <div className="flex justify-between border-b border-border/60 pb-2">
                  <span className="text-muted-foreground">
                    Férias ({resultadoFerias.diasGozoEfetivo} dias de gozo)
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatarMoeda(resultadoFerias.valorFeriasGozoCentavos)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-border/60 pb-2">
                  <span className="text-muted-foreground">
                    (+) 1/3 Constitucional sobre Férias
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatarMoeda(resultadoFerias.tercoConstitucionalCentavos)}
                  </span>
                </div>
                {resultadoFerias.diasAbonoVendidos > 0 && (
                  <div className="flex justify-between border-b border-border/60 pb-2">
                    <span className="text-muted-foreground">
                      (+) Abono Pecuniário ({resultadoFerias.diasAbonoVendidos}d
                      + 1/3 isento)
                    </span>
                    <span className="font-semibold text-success tabular-nums">
                      {formatarMoeda(
                        resultadoFerias.valorAbonoPecuniarioCentavos +
                          resultadoFerias.tercoSobreAbonoCentavos
                      )}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-b border-border/60 pb-2">
                  <span className="text-muted-foreground">
                    (-) INSS Progressivo Estimado
                  </span>
                  <span className="text-destructive tabular-nums">
                    - {formatarMoeda(resultadoFerias.inssEstimadoCentavos)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between pt-2">
                  <span className="font-display font-extrabold">
                    Líquido Estimado de Férias
                  </span>
                  <span className="font-display text-2xl font-extrabold text-primary tabular-nums">
                    {formatarMoeda(resultadoFerias.liquidoEstimadoCentavos)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* MODAL NOVO COLABORADOR */}
      <Dialog open={modalColabAberto} onOpenChange={setModalColabAberto}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Novo Colaborador — {empresaAtual?.nome}</DialogTitle>
            <DialogDescription>
              Cadastro vinculado à empresa para folha de ponto, recibos e
              simulação trabalhista.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={salvarColaborador} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Nome completo</Label>
              <Input
                placeholder="Ex.: Marcos Vinícius Rocha"
                value={novoColab.nome}
                onChange={(e) =>
                  setNovoColab({ ...novoColab, nome: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Cargo / Função</Label>
              <Input
                placeholder="Ex.: Assistente Financeiro"
                value={novoColab.cargo}
                onChange={(e) =>
                  setNovoColab({ ...novoColab, cargo: e.target.value })
                }
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Salário Base (R$)</Label>
                <Input
                  placeholder="2.800,00"
                  value={novoColab.salario_base}
                  onChange={(e) =>
                    setNovoColab({ ...novoColab, salario_base: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Data de Admissão</Label>
                <Input
                  type="date"
                  value={novoColab.data_admissao}
                  onChange={(e) =>
                    setNovoColab({
                      ...novoColab,
                      data_admissao: e.target.value,
                    })
                  }
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setModalColabAberto(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">Salvar colaborador</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
