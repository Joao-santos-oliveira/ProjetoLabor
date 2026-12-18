"use client";

import * as React from "react";
import { ConfiguracaoFinanceiraDialog } from "@/components/financeiro/configuracao-financeira-dialog";
import { GraficosFinanceiros } from "@/components/financeiro/graficos-financeiros";
import { DashboardPdf } from "@/components/financeiro/dashboard-pdf";
import { lerConfiguracaoFinanceira, type ConfiguracaoFinanceira } from "@/lib/configuracao-financeira";
import {
  Archive,
  Trash2,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Landmark,
  Pencil,
  Plus,
  Receipt,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { gerarExcelFinanceiro } from "@/app/(app)/financeiro/exportacao";
import {
  arquivarLancamentoAction,
  removerMesFinanceiroAction,
  restaurarMesFinanceiroAction,
  abrirCompetenciaFinanceiraAction,
  atualizarLancamentoInlineAction,
  criarContaBancariaAction,
  criarLancamentoAction,
  criarNotinhaAction,
  importarLancamentosLoteAction,
} from "@/app/(app)/financeiro/actions";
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
import {
  calcularDre,
  calcularEntradasSaidas,
  FORMA_PAGAMENTO_LABELS,
  formatarCompetenciaCurta,
  formatarCompetenciaExtenso,
  parseImportacaoPlanilha,
  type RegimeDre,
} from "@/lib/financeiro";
import { centavosParaReais, formatarMoeda, parseMoedaInput } from "@/lib/money";
import { cn } from "@/lib/utils";
import type {
  Categoria,
  ContaBancaria,
  ContratoComEmpresa,
  EmpresaComRelacoes,
  FormaPagamento,
  LancamentoComRelacoes,
  Notinha,
  StatusLancamento,
  TipoLancamento,
  TipoNotinha,
} from "@/types/database";

interface FinanceiroClientProps {
  empresas: EmpresaComRelacoes[];
  categorias: Categoria[];
  contasIniciais: ContaBancaria[];
  lancamentosIniciais: LancamentoComRelacoes[];
  notinhasIniciais: Notinha[];
  contratos: ContratoComEmpresa[];
  empresaInicialId?: string;
  podeEditar: boolean;
  isDevPreview: boolean;
}

function dataHoje() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

export function FinanceiroClient({
  empresas,
  categorias,
  contasIniciais,
  lancamentosIniciais,
  notinhasIniciais,
  contratos,
  empresaInicialId,
  podeEditar,
}: FinanceiroClientProps) {
  const [empresaId, setEmpresaId] = React.useState<string>(() => {
    if (
      empresaInicialId &&
      empresas.some((e) => e.id === empresaInicialId)
    ) {
      return empresaInicialId;
    }
    return empresas[0]?.id ?? "";
  });

  const [competencia, setCompetencia] = React.useState<string>(() => dataHoje().slice(0, 7));
  const [aba, setAba] = React.useState("planilha");
  const [mesesAbertos, setMesesAbertos] = React.useState<Record<string, string[]>>({});
  const [novoMesAberto, setNovoMesAberto] = React.useState(false);
  const [novoMes, setNovoMes] = React.useState(competencia);
  const [abrindoMes, setAbrindoMes] = React.useState(false);
  const [removerMesAberto, setRemoverMesAberto] = React.useState(false);
  const [removendoMes, setRemovendoMes] = React.useState(false);
  const [restaurarMesAberto, setRestaurarMesAberto] = React.useState(false);
  const [mesParaRestaurar, setMesParaRestaurar] = React.useState("");
  const [mesesRemovidos, setMesesRemovidos] = React.useState<Record<string, string[]>>({});
  const [exportandoExcel, setExportandoExcel] = React.useState(false);
  const [salvandoRapido, setSalvandoRapido] = React.useState(false);
  const [modoApresentacao, setModoApresentacao] = React.useState(false);
  const [configuracoes, setConfiguracoes] = React.useState<Record<string, ConfiguracaoFinanceira>>({});
  const config = React.useMemo(() => configuracoes[empresaId] ?? lerConfiguracaoFinanceira(
    empresas.find((e) => e.id === empresaId)?.configuracao_financeira
  ), [configuracoes, empresaId, empresas]);
  const [regimeSelecionado, setRegimeDre] = React.useState<RegimeDre | null>(null);
  const regimeDre = regimeSelecionado ?? config.regime;

  const [lancamentos, setLancamentos] =
    React.useState<LancamentoComRelacoes[]>(lancamentosIniciais);
  const [contas, setContas] = React.useState<ContaBancaria[]>(contasIniciais);
  const [notinhas, setNotinhas] = React.useState<Notinha[]>(notinhasIniciais);

  // Filtros da Planilha RXD
  const [filtroTipo, setFiltroTipo] = React.useState<
    "todos" | "receita" | "despesa"
  >("todos");
  const [buscaPlanilha, setBuscaPlanilha] = React.useState("");

  // Edição inline na planilha
  const [editandoId, setEditandoId] = React.useState<string | null>(null);
  const [draftInline, setDraftInline] = React.useState<{
    data_lancamento: string;
    descricao: string;
    favorecido: string;
    categoria_id: string;
    contrato_id: string;
    forma_pagamento: FormaPagamento;
    status: StatusLancamento;
    valor: string;
  } | null>(null);

  // Novo lançamento modal
  const [modalNovoAberto, setModalNovoAberto] = React.useState(false);
  const [novoLanc, setNovoLanc] = React.useState<{
    tipo: TipoLancamento;
    data_lancamento: string;
    descricao: string;
    favorecido: string;
    categoria_id: string;
    contrato_id: string;
    conta_bancaria_id: string;
    forma_pagamento: FormaPagamento;
    status: StatusLancamento;
    valor: string;
    observacao: string;
  }>(() => ({
    tipo: "receita",
    data_lancamento: "2026-12-15",
    descricao: "",
    favorecido: "",
    categoria_id: categorias.find((c) => c.tipo === "receita")?.id ?? "",
    contrato_id: "",
    conta_bancaria_id: "nenhuma",
    forma_pagamento: "pix",
    status: "pago",
    valor: "",
    observacao: "",
  }));

  // Importação Excel / CSV modal
  const [modalImportarAberto, setModalImportarAberto] = React.useState(false);
  const [textoImportacao, setTextoImportacao] = React.useState("");
  const [tipoImportacao, setTipoImportacao] =
    React.useState<TipoLancamento>("despesa");
  const [categoriaImportacaoId, setCategoriaImportacaoId] = React.useState(
    () => categorias.find((c) => c.tipo === "despesa")?.id ?? ""
  );

  // Nova conta bancária modal
  const [modalContaAberto, setModalContaAberto] = React.useState(false);
  const [novaConta, setNovaConta] = React.useState({
    nome: "",
    banco: "",
    numero_conta: "",
    responsavel: "",
    saldo_inicial: "0,00",
  });

  // Nova notinha inline
  const [novaNotinha, setNovaNotinha] = React.useState<{
    data_lancamento: string;
    cliente_descricao: string;
    tipo: TipoNotinha;
    valor: string;
  }>({
    data_lancamento: "2026-12-16",
    cliente_descricao: "",
    tipo: "a_prazo",
    valor: "",
  });

  // Linhas expandidas na DRE
  const [dreExpandidas, setDreExpandidas] = React.useState<
    Record<string, boolean>
  >({
    "01": true,
    "07": true,
  });

  const empresaAtual = empresas.find((e) => e.id === empresaId) ?? null;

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

  const mesesArquivados = Object.keys(empresas.find((e) => e.id === empresaId)?.competencias_arquivadas ?? {});
  const mesesDisponiveis = React.useMemo(() => {
    const set = new Set<string>([dataHoje().slice(0, 7), competencia]);
    for (const mes of empresas.find((e) => e.id === empresaId)?.competencias_financeiras ?? []) set.add(mes);
    for (const mes of mesesAbertos[empresaId] ?? []) set.add(mes);
    for (const l of lancamentosEmpresa) {
      set.add(l.competencia);
    }
    const arquivados = empresas.find((e) => e.id === empresaId)?.competencias_arquivadas ?? {};
    return Array.from(set).filter((m) => !(mesesRemovidos[empresaId] ?? []).includes(m) && !arquivados[m]).sort();
  }, [lancamentosEmpresa, competencia, empresas, empresaId, mesesAbertos, mesesRemovidos]);

  const dre = React.useMemo(
    () =>
      calcularDre({
        lancamentos: lancamentosEmpresa,
        categorias,
        meses: mesesDisponiveis,
        regime: regimeDre,
        configuracao: config,
      }),
    [lancamentosEmpresa, categorias, mesesDisponiveis, regimeDre, config]
  );

  const resumoMes = React.useMemo(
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

  const linhasPlanilha = React.useMemo(() => {
    const termo = buscaPlanilha.trim().toLowerCase();
    return lancamentosEmpresa
      .filter((l) => l.competencia === competencia)
      .filter((l) => (filtroTipo === "todos" ? true : l.tipo === filtroTipo))
      .filter((l) => {
        if (!termo) return true;
        return (
          l.descricao.toLowerCase().includes(termo) ||
          l.favorecido.toLowerCase().includes(termo) ||
          l.categoria_nome.toLowerCase().includes(termo)
        );
      })
      .sort((a, b) => b.data_lancamento.localeCompare(a.data_lancamento));
  }, [lancamentosEmpresa, competencia, filtroTipo, buscaPlanilha]);

  const previewImportacao = React.useMemo(
    () =>
      parseImportacaoPlanilha(textoImportacao, tipoImportacao, competencia),
    [textoImportacao, tipoImportacao, competencia]
  );

  const podeEditarTela = podeEditar && !modoApresentacao && !mesesArquivados.includes(competencia);

  // Linha rápida no topo da planilha (estilo Excel): digita e aperta Enter
  const [rapido, setRapido] = React.useState<{
    tipo: TipoLancamento;
    data_lancamento: string;
    descricao: string;
    favorecido: string;
    categoria_id: string;
    forma_pagamento: FormaPagamento;
    valor: string;
  }>(() => ({
    tipo: "despesa",
    data_lancamento: dataHoje(),
    descricao: "",
    favorecido: "",
    categoria_id: categorias.find((c) => c.tipo === "despesa")?.id ?? "",
    forma_pagamento: "pix",
    valor: "",
  }));

  function selecionarCompetencia(mes: string) {
    setCompetencia(mes);
    setRapido((anterior) => ({ ...anterior, data_lancamento: mes === dataHoje().slice(0, 7) ? dataHoje() : `${mes}-01` }));
  }

  async function abrirNovoMes(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!empresaId || !novoMes || abrindoMes) return;
    setAbrindoMes(true);
    try {
      if (mesesArquivados.includes(novoMes) || (mesesRemovidos[empresaId] ?? []).includes(novoMes)) {
        toast.error("Este mês está arquivado. Use Restaurar meses."); return;
      }
      const resposta = await abrirCompetenciaFinanceiraAction(empresaId, novoMes);
      if (!resposta.ok) { toast.error(resposta.message); return; }
      setMesesAbertos((prev) => ({ ...prev, [empresaId]: [...(prev[empresaId] ?? []), novoMes] }));
      selecionarCompetencia(novoMes);
      setAba("planilha");
      setNovoMesAberto(false);
      toast.success("Mês disponível na planilha.");
    } catch { toast.error("Não foi possível abrir o mês."); }
    finally { setAbrindoMes(false); }
  }

  async function exportarExcel() {
    if (exportandoExcel) return;
    setExportandoExcel(true);
    try {
      const arquivo = await gerarExcelFinanceiro({ empresa: empresaAtual?.nome ?? "Labor Consultoria",
        competencia, dre: dre.linhas, regime: regimeDre,
        lancamentos: lancamentosEmpresa.filter((l) => l.competencia === competencia ||
          (regimeDre === "caixa" && l.data_lancamento.slice(0, 7) === competencia && l.status === "pago")) });
      const bytes = Uint8Array.from(atob(arquivo), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes],
        { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `financeiro-${(empresaAtual?.nome ?? "labor").replace(/[^\p{L}\p{N}]+/gu, "-")}-${competencia}.xlsx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Excel formatado exportado.");
    } catch { toast.error("Não foi possível gerar o Excel."); }
    finally { setExportandoExcel(false); }
  }

  const totaisPlanilha = React.useMemo(() => {
    let entradas = 0;
    let saidas = 0;
    for (const l of linhasPlanilha) {
      if (l.tipo === "receita") entradas += l.valor_centavos;
      else saidas += l.valor_centavos;
    }
    return { entradas, saidas, saldo: entradas - saidas };
  }, [linhasPlanilha]);

  async function salvarRapido() {
    if (!empresaId || salvandoRapido) return;
    if (!rapido.descricao.trim() || !rapido.valor.trim()) {
      toast.error("Preencha a descrição e o valor para lançar.");
      return;
    }
    const comp = rapido.data_lancamento.slice(0, 7) || competencia;
    const conta = contasEmpresa[0] ?? null;
    setSalvandoRapido(true);
    const res = await criarLancamentoAction({
      empresa_id: empresaId,
      categoria_id: rapido.categoria_id,
      conta_bancaria_id: conta?.id ?? null,
      tipo: rapido.tipo,
      data_lancamento: rapido.data_lancamento,
      competencia: comp,
      descricao: rapido.descricao,
      favorecido: rapido.favorecido,
      valor: rapido.valor,
      forma_pagamento: rapido.forma_pagamento,
      status: "pago",
    }).catch(() => ({ ok: false, message: "Não foi possível salvar o lançamento.", id: undefined }));
    setSalvandoRapido(false);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    {
      const cat = categorias.find((c) => c.id === rapido.categoria_id);
      const agora = new Date().toISOString();
      const criado: LancamentoComRelacoes = {
        id: res.id ?? `lanc-${crypto.randomUUID()}`,
        empresa_id: empresaId,
        categoria_id: rapido.categoria_id,
        conta_bancaria_id: conta?.id ?? null,
        tipo: rapido.tipo,
        data_lancamento: rapido.data_lancamento,
        competencia: comp,
        descricao: rapido.descricao,
        favorecido: rapido.favorecido,
        valor_centavos: parseMoedaInput(rapido.valor) ?? 0,
        forma_pagamento: rapido.forma_pagamento,
        status: "pago",
        parcela: null,
        observacao: null,
        categoria_nome: cat?.nome ?? "Geral",
        grupo_dre: cat?.grupo_dre ?? "despesa_operacional",
        conta_bancaria_nome: conta?.nome ?? null,
        criado_em: agora,
        atualizado_em: agora,
        arquivado_em: null,
      };
      setLancamentos((prev) => [criado, ...prev]);
    }
    setCompetencia(comp);
    toast.success("Linha lançada na planilha.");
    setRapido((prev) => ({ ...prev, descricao: "", favorecido: "", valor: "" }));
  }

  function abrirModalNovo(tipo: TipoLancamento) {
    const primeiraCat =
      categorias.find((c) => c.tipo === tipo)?.id ?? categorias[0]?.id ?? "";
    setNovoLanc({
      tipo,
      data_lancamento: `${competencia}-15`,
      descricao: "",
      favorecido: "",
      categoria_id: primeiraCat,
      contrato_id: "",
      conta_bancaria_id: contasEmpresa[0]?.id ?? "nenhuma",
      forma_pagamento: "pix",
      status: "pago",
      valor: "",
      observacao: "",
    });
    setModalNovoAberto(true);
  }

  async function salvarNovoLancamento(e: React.FormEvent) {
    e.preventDefault();
    if (!empresaId) return;

    const comp = novoLanc.data_lancamento.slice(0, 7) || competencia;
    const res = await criarLancamentoAction({
      empresa_id: empresaId,
      categoria_id: novoLanc.categoria_id,
      contrato_id: novoLanc.contrato_id || null,
      conta_bancaria_id:
        novoLanc.conta_bancaria_id === "nenhuma"
          ? null
          : novoLanc.conta_bancaria_id,
      tipo: novoLanc.tipo,
      data_lancamento: novoLanc.data_lancamento,
      competencia: comp,
      descricao: novoLanc.descricao,
      favorecido: novoLanc.favorecido,
      valor: novoLanc.valor,
      forma_pagamento: novoLanc.forma_pagamento,
      status: novoLanc.status,
      observacao: novoLanc.observacao,
    });

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    {
      const cat = categorias.find((c) => c.id === novoLanc.categoria_id);
      const conta = contasEmpresa.find(
        (c) => c.id === novoLanc.conta_bancaria_id
      );
      const agora = new Date().toISOString();
      const criado: LancamentoComRelacoes = {
        id: res.id ?? `lanc-${crypto.randomUUID()}`,
        empresa_id: empresaId,
        categoria_id: novoLanc.categoria_id,
        contrato_id: novoLanc.contrato_id || null,
        conta_bancaria_id: conta?.id ?? null,
        tipo: novoLanc.tipo,
        data_lancamento: novoLanc.data_lancamento,
        competencia: comp,
        descricao: novoLanc.descricao,
        favorecido: novoLanc.favorecido,
        valor_centavos: parseMoedaInput(novoLanc.valor) ?? 0,
        forma_pagamento: novoLanc.forma_pagamento,
        status: novoLanc.status,
        parcela: null,
        observacao: novoLanc.observacao || null,
        categoria_nome: cat?.nome ?? "Geral",
        grupo_dre: cat?.grupo_dre ?? "despesa_operacional",
        conta_bancaria_nome: conta?.nome ?? null,
        criado_em: agora,
        atualizado_em: agora,
        arquivado_em: null,
      };
      setLancamentos((prev) => [criado, ...prev]);
    }
    setCompetencia(comp);

    toast.success("Salvo automaticamente na planilha e na DRE.");
    setModalNovoAberto(false);
  }

  function iniciarEdicaoInline(l: LancamentoComRelacoes) {
    setEditandoId(l.id);
    setDraftInline({
      data_lancamento: l.data_lancamento,
      descricao: l.descricao,
      favorecido: l.favorecido,
      categoria_id: l.categoria_id,
      contrato_id: l.contrato_id ?? "",
      forma_pagamento: l.forma_pagamento,
      status: l.status,
      valor: centavosParaReais(l.valor_centavos).toFixed(2).replace(".", ","),
    });
  }

  async function confirmarEdicaoInline(original: LancamentoComRelacoes) {
    if (!draftInline) return;
    const comp = draftInline.data_lancamento.slice(0, 7) || original.competencia;

    const res = await atualizarLancamentoInlineAction(original.id, {
      empresa_id: original.empresa_id,
      categoria_id: draftInline.categoria_id,
      contrato_id: draftInline.contrato_id || null,
      conta_bancaria_id: original.conta_bancaria_id,
      tipo: original.tipo,
      data_lancamento: draftInline.data_lancamento,
      competencia: comp,
      descricao: draftInline.descricao,
      favorecido: draftInline.favorecido,
      valor: draftInline.valor,
      forma_pagamento: draftInline.forma_pagamento,
      status: draftInline.status,
      parcela: original.parcela ?? undefined,
      observacao: original.observacao ?? undefined,
    });

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    const cat = categorias.find((c) => c.id === draftInline.categoria_id);
    const novoValor = parseMoedaInput(draftInline.valor) ?? original.valor_centavos;

    setLancamentos((prev) =>
      prev.map((item) =>
        item.id === original.id
          ? {
              ...item,
              data_lancamento: draftInline.data_lancamento,
              competencia: comp,
              descricao: draftInline.descricao,
              favorecido: draftInline.favorecido,
              categoria_id: draftInline.categoria_id,
              contrato_id: draftInline.contrato_id || null,
              categoria_nome: cat?.nome ?? item.categoria_nome,
              grupo_dre: cat?.grupo_dre ?? item.grupo_dre,
              forma_pagamento: draftInline.forma_pagamento,
              status: draftInline.status,
              valor_centavos: novoValor,
              atualizado_em: new Date().toISOString(),
            }
          : item
      )
    );

    setEditandoId(null);
    setDraftInline(null);
    toast.success("Salvo");
  }

  async function removerMesSelecionado() {
    setRemovendoMes(true);
    const res = await removerMesFinanceiroAction(empresaId, competencia).catch(() => ({ ok: false, message: "Não foi possível remover o mês." }));
    setRemovendoMes(false);
    if (!res.ok) { toast.error(res.message); return; }
    const agora = new Date().toISOString();
    setLancamentos((prev) => prev.map((l) => l.empresa_id === empresaId && l.competencia === competencia && !l.arquivado_em ? { ...l, arquivado_em: agora } : l));
    setNotinhas((prev) => prev.map((n) => n.empresa_id === empresaId && n.competencia === competencia && !n.arquivado_em ? { ...n, arquivado_em: agora } : n));
    setMesesRemovidos((prev) => ({ ...prev, [empresaId]: [...(prev[empresaId] ?? []), competencia] }));
    setRemoverMesAberto(false);
    toast.success(res.message);
    window.location.reload();
  }

  async function arquivarComDesfazer(l: LancamentoComRelacoes) {
    const res = await arquivarLancamentoAction(l.id, l.empresa_id, true);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    const agora = new Date().toISOString();
    setLancamentos((prev) =>
      prev.map((item) =>
        item.id === l.id ? { ...item, arquivado_em: agora } : item
      )
    );

    toast("Lançamento arquivado.", {
      action: {
        label: "Desfazer",
        onClick: async () => {
          await arquivarLancamentoAction(l.id, l.empresa_id, false);
          setLancamentos((prev) =>
            prev.map((item) =>
              item.id === l.id ? { ...item, arquivado_em: null } : item
            )
          );
          toast.success("Lançamento restaurado.");
        },
      },
    });
  }

  async function confirmarImportacaoLote() {
    const validas = previewImportacao.filter((p) => p.valida);
    if (!validas.length || !empresaId) {
      toast.error("Nenhuma linha válida para importar.");
      return;
    }

    const contaPadrao = contasEmpresa[0]?.id ?? null;
    const payload = validas.map((v) => ({
      empresa_id: empresaId,
      categoria_id: categoriaImportacaoId,
      conta_bancaria_id: contaPadrao,
      tipo: v.tipo,
      data_lancamento: v.data_lancamento,
      competencia: v.competencia,
      descricao: v.descricao,
      favorecido: v.favorecido,
      valor_centavos: v.valor_centavos,
      forma_pagamento: v.forma_pagamento,
      observacao: v.observacao,
    }));

    const res = await importarLancamentosLoteAction(payload);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    {
      const cat = categorias.find((c) => c.id === categoriaImportacaoId);
      const contaNome = contasEmpresa[0]?.nome ?? null;
      const agora = new Date().toISOString();
      const novos: LancamentoComRelacoes[] = payload.map((p, index) => ({
        ...p,
        id: res.ids?.[index] ?? `imp-${crypto.randomUUID()}`,
        status: p.tipo === "receita" && p.forma_pagamento === "notinha" ? "pendente" : "pago",
        parcela: null,
        observacao: p.observacao || null,
        categoria_nome: cat?.nome ?? "Importado",
        grupo_dre: cat?.grupo_dre ?? "despesa_operacional",
        conta_bancaria_nome: contaNome,
        criado_em: agora,
        atualizado_em: agora,
        arquivado_em: null,
      }));
      setLancamentos((prev) => [...novos, ...prev]);
    }

    toast.success(res.message);
    setTextoImportacao("");
    setModalImportarAberto(false);
  }

  function handleUploadCsvArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setTextoImportacao(reader.result);
      }
    };
    reader.readAsText(file, "UTF-8");
  }

  async function salvarNovaConta(e: React.FormEvent) {
    e.preventDefault();
    if (!empresaId) return;

    const res = await criarContaBancariaAction({
      empresa_id: empresaId,
      ...novaConta,
    });
    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    {
      const agora = new Date().toISOString();
      setContas((prev) => [
        ...prev,
        {
          id: res.id ?? `conta-${crypto.randomUUID()}`,
          empresa_id: empresaId,
          nome: novaConta.nome,
          banco: novaConta.banco,
          numero_conta: novaConta.numero_conta,
          responsavel: novaConta.responsavel,
          saldo_inicial_centavos: parseMoedaInput(novaConta.saldo_inicial) ?? 0,
          criado_em: agora,
          atualizado_em: agora,
          arquivado_em: null,
        },
      ]);
    }

    toast.success(res.message);
    setNovaConta({
      nome: "",
      banco: "",
      numero_conta: "",
      responsavel: "",
      saldo_inicial: "0,00",
    });
    setModalContaAberto(false);
  }

  async function adicionarNotinha(e: React.FormEvent) {
    e.preventDefault();
    if (!empresaId) return;
    const comp = novaNotinha.data_lancamento.slice(0, 7) || competencia;

    const res = await criarNotinhaAction({
      empresa_id: empresaId,
      data_lancamento: novaNotinha.data_lancamento,
      competencia: comp,
      cliente_descricao: novaNotinha.cliente_descricao,
      tipo: novaNotinha.tipo,
      valor: novaNotinha.valor,
    });

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    {
      const agora = new Date().toISOString();
      setNotinhas((prev) => [
        {
          id: res.id ?? `not-${crypto.randomUUID()}`,
          empresa_id: empresaId,
          data_lancamento: novaNotinha.data_lancamento,
          competencia: comp,
          cliente_descricao: novaNotinha.cliente_descricao,
          tipo: novaNotinha.tipo,
          valor_centavos: parseMoedaInput(novaNotinha.valor) ?? 0,
          observacao: null,
          criado_em: agora,
          atualizado_em: agora,
          arquivado_em: null,
        },
        ...prev,
      ]);
    }

    toast.success(res.message);
    setNovaNotinha((prev) => ({ ...prev, cliente_descricao: "", valor: "" }));
  }

  function exportarPlanilhaCsv() {
    const cabecalho = [
      "Data",
      "Competencia",
      "Tipo",
      "Descricao",
      "Favorecido",
      "Categoria",
      "Forma_Pagamento",
      "Status",
      "Valor_BRL",
    ];
    const linhasCsv = linhasPlanilha.map((l) => [
      formatarDataBR(l.data_lancamento),
      l.competencia,
      l.tipo === "receita" ? "Receita" : "Despesa",
      `"${l.descricao.replace(/"/g, '""')}"`,
      `"${l.favorecido.replace(/"/g, '""')}"`,
      `"${l.categoria_nome.replace(/"/g, '""')}"`,
      FORMA_PAGAMENTO_LABELS[l.forma_pagamento],
      l.status === "pago" ? "Liquidado" : "Pendente",
      centavosParaReais(l.valor_centavos).toFixed(2).replace(".", ","),
    ]);

    const conteudo =
      "\uFEFF" +
      [cabecalho.join(";"), ...linhasCsv.map((r) => r.join(";"))].join("\n");
    const blob = new Blob([conteudo], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `planilha-${empresaAtual?.nome.toLowerCase().replace(/\s+/g, "-") ?? "labor"}-${competencia}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Planilha compatível com Excel exportada.");
  }

  // Dados para o Gráfico Interativo SVG (mês a mês)
  const serieGrafico = React.useMemo(() => {
    const linhaLl = dre.linhas.find((l) => l.codigo === "15");
    return mesesDisponiveis.map((m) => {
      const movimentos = lancamentosEmpresa.filter(
        (l) =>
          (regimeDre === "caixa" ? l.data_lancamento.slice(0, 7) : l.competencia) === m &&
          (regimeDre !== "caixa" || l.status === "pago")
      );
      const rec = movimentos.filter((l) => l.tipo === "receita").reduce((s, l) => s + l.valor_centavos, 0);
      const saidas = movimentos.filter((l) => l.tipo === "despesa").reduce((s, l) => s + l.valor_centavos, 0);
      const res = linhaLl?.valoresPorMes[m] ?? 0;
      return {
        mes: m,
        rotulo: formatarCompetenciaCurta(m),
        receitas: rec,
        despesas: saidas,
        resultado: res,
      };
    });
  }, [dre, mesesDisponiveis, lancamentosEmpresa, regimeDre]);

  return (
    <div className="space-y-8 pt-2 pb-12">
      {/* Cabeçalho Editorial + Controles de Empresa / Mês / Modo Cliente */}
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Financeiro · Planilhas Nativas & DRE
            </p>
            {modoApresentacao && (
              <Badge variant="gold">Modo Apresentação ao Cliente</Badge>
            )}
          </div>
          <h1 className="font-display display-tight text-4xl font-extrabold text-foreground sm:text-5xl">
            {empresaAtual ? empresaAtual.nome : "Demonstrativo Financeiro."}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Planilha viva pronta para reunião com o cliente — sem fórmulas
            quebradas, com apuração automática de Entradas x Saídas e DRE.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={empresaId} onValueChange={(id) => {
            setEmpresaId(id);
            setRegimeDre(null);
            selecionarCompetencia(dataHoje().slice(0, 7));
            if (aba === "notinhas") setAba("planilha");
          }}>
            <SelectTrigger className="w-[230px] bg-card shadow-soft">
              <Building2 className="mr-1.5 h-4 w-4 text-primary" />
              <SelectValue placeholder="Selecione a empresa" />
            </SelectTrigger>
            <SelectContent>
              {empresas.map((emp) => (
                <SelectItem key={emp.id} value={emp.id}>
                  {emp.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {podeEditar && empresaId && !modoApresentacao && (
            <ConfiguracaoFinanceiraDialog key={empresaId} empresaId={empresaId} configuracao={config}
              onSalvar={(nova) => {
                setConfiguracoes((anterior) => ({ ...anterior, [empresaId]: nova }));
                setRegimeDre(null);
                if (!nova.mostrarNotinhas && aba === "notinhas") setAba("planilha");
              }} />
          )}

          <Select value={competencia} onValueChange={selecionarCompetencia}>
            <SelectTrigger className="w-[150px] bg-card shadow-soft">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {!mesesDisponiveis.includes(competencia) && <SelectItem value={competencia} disabled>{formatarCompetenciaCurta(competencia)} · arquivado</SelectItem>}
              {mesesDisponiveis.map((m) => (
                <SelectItem key={m} value={m}>
                  {formatarCompetenciaCurta(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {podeEditar && empresaId && !modoApresentacao && (
            <Dialog open={novoMesAberto} onOpenChange={(open) => { setNovoMesAberto(open); if (open) setNovoMes(competencia); }}>
              <Button variant="outline" onClick={() => setNovoMesAberto(true)}><Plus className="h-4 w-4" /> Novo mês</Button>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Criar planilha de mês</DialogTitle>
                  <DialogDescription>Abra um período vazio para esta empresa. Os lançamentos anteriores serão preservados.</DialogDescription>
                </DialogHeader>
                <form onSubmit={abrirNovoMes} className="space-y-4">
                  <Label htmlFor="novo-mes">Mês de competência</Label>
                  <Input id="novo-mes" type="month" value={novoMes} onChange={(e) => setNovoMes(e.target.value)} required />
                  <Button type="submit" disabled={abrindoMes}>{abrindoMes ? "Abrindo..." : "Abrir planilha"}</Button>
                </form>
              </DialogContent>
            </Dialog>
          )}

          {podeEditar && empresaId && !modoApresentacao && (
            <Dialog open={removerMesAberto} onOpenChange={setRemoverMesAberto}>
              <Button variant="outline" onClick={() => setRemoverMesAberto(true)}><Trash2 className="h-4 w-4" /> Remover mês</Button>
              <DialogContent>
                <DialogHeader><DialogTitle>Remover {formatarCompetenciaExtenso(competencia)}?</DialogTitle>
                  <DialogDescription>Os lançamentos e notinhas de {empresaAtual?.nome} nesta competência serão arquivados e sairão da planilha.</DialogDescription>
                </DialogHeader>
                <DialogFooter><Button variant="outline" onClick={() => setRemoverMesAberto(false)}>Cancelar</Button>
                  <Button variant="destructive" disabled={removendoMes} onClick={() => void removerMesSelecionado()}>{removendoMes ? "Removendo..." : "Remover mês"}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {podeEditar && empresaId && !modoApresentacao && (mesesArquivados.length > 0 || (mesesRemovidos[empresaId] ?? []).length > 0) && (
            <Dialog open={restaurarMesAberto} onOpenChange={setRestaurarMesAberto}>
              <Button variant="outline" onClick={() => {
                setMesParaRestaurar([...new Set([...mesesArquivados, ...(mesesRemovidos[empresaId] ?? [])])][0] ?? "");
                setRestaurarMesAberto(true);
              }}><Archive className="h-4 w-4" /> Restaurar meses</Button>
              <DialogContent><DialogHeader><DialogTitle>Restaurar mês arquivado</DialogTitle>
                <DialogDescription>Recupere os lançamentos arquivados junto com o mês.</DialogDescription></DialogHeader>
                <select className="h-10 rounded-xl border border-input bg-card px-3" value={mesParaRestaurar}
                  onChange={(e) => setMesParaRestaurar(e.target.value)}>
                  {[...new Set([...mesesArquivados, ...(mesesRemovidos[empresaId] ?? [])])].sort().map((m) =>
                    <option key={m} value={m}>{formatarCompetenciaExtenso(m)}</option>)}
                </select>
                <DialogFooter><Button disabled={!mesParaRestaurar || removendoMes} onClick={async () => {
                  setRemovendoMes(true);
                  const res = await restaurarMesFinanceiroAction(empresaId, mesParaRestaurar).catch(() => ({ ok: false, message: "Falha ao restaurar." }));
                  setRemovendoMes(false);
                  if (!res.ok) { toast.error(res.message); return; }
                  window.location.reload();
                }}>Restaurar</Button></DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          <Button
            variant={modoApresentacao ? "default" : "outline"}
            onClick={() => setModoApresentacao((v) => !v)}
            title="Oculta botões de edição para apresentar a tela limpa ao cliente"
          >
            {modoApresentacao ? (
              <>
                <EyeOff className="h-4 w-4" />
                Sair da Apresentação
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" />
                Modo Cliente
              </>
            )}
          </Button>
          <DashboardPdf empresa={empresaAtual?.nome ?? "Labor Consultoria"} mes={competencia}
            lancamentos={lancamentosEmpresa.filter((l) => l.competencia === competencia)} dre={dre.linhas} serie={serieGrafico} />
        </div>
      </div>

      {/* Faixa de Indicadores Abertos do Mês Selecionado */}
      <div className="grid gap-6 border-y border-border/80 py-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Entradas ({formatarCompetenciaCurta(competencia)})
          </p>
          <p className="font-display text-3xl font-extrabold text-success tabular-nums">
            {formatarMoeda(resumoMes.totalEntradasCentavos)}
          </p>
          <p className="text-xs text-muted-foreground">
            {resumoMes.pendentesReceberCentavos > 0
              ? `${formatarMoeda(resumoMes.pendentesReceberCentavos)} a receber`
              : "100% liquidado no mês"}
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Saídas ({formatarCompetenciaCurta(competencia)})
          </p>
          <p className="font-display text-3xl font-extrabold text-foreground tabular-nums">
            {formatarMoeda(resumoMes.totalSaidasCentavos)}
          </p>
          <p className="text-xs text-muted-foreground">
            {resumoMes.saidasPorCategoria.length} grupo(s) movimentados
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Sobras do Período
          </p>
          <p
            className={cn(
              "font-display text-3xl font-extrabold tabular-nums",
              resumoMes.sobrasCentavos >= 0
                ? "text-primary"
                : "text-destructive"
            )}
          >
            {formatarMoeda(resumoMes.sobrasCentavos)}
          </p>
          <p className="text-xs text-muted-foreground">
            Entradas menos saídas do mês
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Margem Líquida Acumulada
          </p>
          <p className="font-display text-3xl font-extrabold text-foreground tabular-nums">
            {dre.resumoAcumulado.margemLiquidaPct.toFixed(1)}%
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            EBITDA: {formatarMoeda(dre.resumoAcumulado.ebitdaCentavos)}
          </p>
        </div>
      </div>

      {/* Abas Principais substituindo as abas do Excel da Labor */}
      {config.mostrarHonorarios && (() => {
        const contratosMes = contratos.filter((c) => c.empresa_id === empresaId && c.status === "ativo" &&
          c.arquivado_em === null && c.data_inicio.slice(0, 7) <= competencia && c.data_fim.slice(0, 7) >= competencia);
        return <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">Honorários da Labor no mês</p>
          <p className="mt-1 font-display text-2xl font-bold">{formatarMoeda(contratosMes.reduce((s, c) => s + c.valor_centavos, 0))}</p>
          <p className="text-xs text-muted-foreground">Valor dos contratos ativos no período. Confira os pagamentos nos lançamentos.</p>
        </div>;
      })()}
      <Tabs value={aba} onValueChange={setAba} className="w-full space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="flex-wrap">
            <TabsTrigger value="planilha">
              <FileSpreadsheet className="h-4 w-4" />
              Planilha Receitas & Despesas
            </TabsTrigger>
            <TabsTrigger value="ent-sai">
              <Landmark className="h-4 w-4" />
              Entradas x Saídas & Contas
            </TabsTrigger>
            <TabsTrigger value="dre">DRE Completa (15 linhas)</TabsTrigger>
            {config.mostrarNotinhas && <TabsTrigger value="notinhas">
              <Receipt className="h-4 w-4" />
              Notinhas (A Prazo)
            </TabsTrigger>}
            <TabsTrigger value="graficos">Evolução & Gráficos</TabsTrigger>
          </TabsList>

          {mesesArquivados.includes(competencia) && <p className="text-sm text-muted-foreground">Esta competência está arquivada. Use Restaurar meses para acessá-la.</p>}
          {podeEditarTela && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModalImportarAberto(true)}
              >
                <Upload className="h-3.5 w-3.5" />
                Importar do Excel
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => abrirModalNovo("despesa")}
              >
                <ArrowDownRight className="h-3.5 w-3.5 text-destructive" />
                Nova Despesa
              </Button>
              <Button size="sm" onClick={() => abrirModalNovo("receita")}>
                <ArrowUpRight className="h-3.5 w-3.5" />
                Nova Receita
              </Button>
            </div>
          )}
        </div>

        {/* ABA 1: PLANILHA RECEITAS & DESPESAS (EDIÇÃO NA LINHA) */}
        <TabsContent value="planilha" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(["todos", "receita", "despesa"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFiltroTipo(t)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors",
                    filtroTipo === t
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
                  )}
                >
                  {t === "todos"
                    ? "Todos os lançamentos"
                    : t === "receita"
                      ? "Aba Receitas"
                      : "Aba Despesas"}
                </button>
              ))}

              <Input
                value={buscaPlanilha}
                onChange={(e) => setBuscaPlanilha(e.target.value)}
                placeholder="Filtrar por descrição, favorecido ou categoria..."
                className="h-9 w-64 bg-card"
              />
            </div>

            <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" disabled={exportandoExcel} onClick={() => void exportarExcel()}>
              <Download className="h-3.5 w-3.5" />
              {exportandoExcel ? "Gerando Excel..." : "Baixar Excel formatado"}
            </Button>
            <Button variant="ghost" size="sm" onClick={exportarPlanilhaCsv}>
              <Download className="h-3.5 w-3.5" />
              Baixar CSV
            </Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-island">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1450px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
                    <th className="px-4 py-3.5">Data</th>
                    <th className="px-4 py-3.5">Descrição</th>
                    <th className="px-4 py-3.5">Favorecido / Origem</th>
                    <th className="px-4 py-3.5">Categoria DRE</th>
                    <th className="px-4 py-3.5">Forma Pag.</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Valor</th>
                    {podeEditarTela && (
                      <th className="px-4 py-3.5 text-right">Ações</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {podeEditarTela && (
                    <tr
                      className="bg-surface-sage/50"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void salvarRapido();
                        }
                      }}
                    >
                      <td className="px-3 py-2">
                        <Input
                          type="date"
                          value={rapido.data_lancamento}
                          onChange={(e) =>
                            setRapido({ ...rapido, data_lancamento: e.target.value })
                          }
                          className="h-8 w-34 text-xs"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          placeholder="Nova linha: descrição..."
                          value={rapido.descricao}
                          onChange={(e) =>
                            setRapido({ ...rapido, descricao: e.target.value })
                          }
                          className="h-8 min-w-44 text-xs"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          placeholder="Favorecido / origem"
                          value={rapido.favorecido}
                          onChange={(e) =>
                            setRapido({ ...rapido, favorecido: e.target.value })
                          }
                          className="h-8 min-w-36 text-xs"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={rapido.categoria_id}
                          onChange={(e) =>
                            setRapido({ ...rapido, categoria_id: e.target.value })
                          }
                          className="h-8 w-56 rounded-md border border-input bg-card px-2 text-xs"
                        >
                          {categorias
                            .filter((c) => c.tipo === rapido.tipo)
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.nome}
                              </option>
                            ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={rapido.forma_pagamento}
                          onChange={(e) =>
                            setRapido({
                              ...rapido,
                              forma_pagamento: e.target.value as FormaPagamento,
                            })
                          }
                          className="h-8 rounded-md border border-input bg-card px-2 text-xs"
                        >
                          {(Object.keys(FORMA_PAGAMENTO_LABELS) as FormaPagamento[]).map(
                            (fp) => (
                              <option key={fp} value={fp}>
                                {FORMA_PAGAMENTO_LABELS[fp]}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => {
                            const novo: TipoLancamento =
                              rapido.tipo === "receita" ? "despesa" : "receita";
                            setRapido({
                              ...rapido,
                              tipo: novo,
                              categoria_id:
                                categorias.find((c) => c.tipo === novo)?.id ?? "",
                            });
                          }}
                          className={cn(
                            "rounded-full px-3 py-1 text-[11px] font-bold",
                            rapido.tipo === "receita"
                              ? "bg-success/15 text-success"
                              : "bg-secondary text-foreground"
                          )}
                        >
                          {rapido.tipo === "receita" ? "+ Receita" : "− Despesa"}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Input
                          placeholder="0,00"
                          value={rapido.valor}
                          onChange={(e) =>
                            setRapido({ ...rapido, valor: e.target.value })
                          }
                          className="ml-auto h-8 w-28 text-right text-xs tabular-nums"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Button
                          size="sm"
                          className="h-8 px-3"
                          disabled={salvandoRapido}
                          onClick={() => void salvarRapido()}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {salvandoRapido ? "Salvando..." : "Lançar"}
                        </Button>
                      </td>
                    </tr>
                  )}
                  {linhasPlanilha.length === 0 ? (
                    <tr>
                      <td
                        colSpan={podeEditarTela ? 8 : 7}
                        className="px-6 py-12 text-center text-sm text-muted-foreground"
                      >
                        Nenhum lançamento encontrado em{" "}
                        {formatarCompetenciaExtenso(competencia)}.
                      </td>
                    </tr>
                  ) : (
                    linhasPlanilha.map((l) => {
                      const emEdicao =
                        editandoId === l.id && draftInline !== null;

                      if (emEdicao && draftInline) {
                        return (
                          <tr key={l.id} className="bg-accent/60">
                            <td className="px-3 py-2">
                              <Input
                                type="date"
                                value={draftInline.data_lancamento}
                                onChange={(e) =>
                                  setDraftInline({
                                    ...draftInline,
                                    data_lancamento: e.target.value,
                                  })
                                }
                                className="h-8 w-34 text-xs"
                              />
                            </td>
                            <td className="px-3 py-2">
                              {l.tipo === "receita" && (
                                <select aria-label="Contrato da receita" value={draftInline.contrato_id}
                                  onChange={(e) => setDraftInline({ ...draftInline, contrato_id: e.target.value })}
                                  className="mb-1 h-8 w-full rounded-md border border-input bg-card px-2 text-xs">
                                  <option value="">Sem contrato</option>
                                  {contratos.filter((c) => c.empresa_id === empresaId && (!c.arquivado_em || c.id === draftInline.contrato_id)).map((c) =>
                                    <option key={c.id} value={c.id}>{c.tipo_consultoria_nome ?? "Contrato"} · {formatarDataBR(c.data_inicio)}</option>)}
                                </select>
                              )}
                              <Input
                                value={draftInline.descricao}
                                onChange={(e) =>
                                  setDraftInline({
                                    ...draftInline,
                                    descricao: e.target.value,
                                  })
                                }
                                className="h-8 min-w-44 text-xs"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <Input
                                value={draftInline.favorecido}
                                onChange={(e) =>
                                  setDraftInline({
                                    ...draftInline,
                                    favorecido: e.target.value,
                                  })
                                }
                                className="h-8 min-w-36 text-xs"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <select
                                value={draftInline.categoria_id}
                                onChange={(e) =>
                                  setDraftInline({
                                    ...draftInline,
                                    categoria_id: e.target.value,
                                  })
                                }
                                className="h-8 rounded-md border border-input bg-card px-2 text-xs"
                              >
                                {categorias
                                  .filter((c) => c.tipo === l.tipo)
                                  .map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.nome}
                                    </option>
                                  ))}
                              </select>
                            </td>
                            <td className="px-3 py-2">
                              <select
                                value={draftInline.forma_pagamento}
                                onChange={(e) =>
                                  setDraftInline({
                                    ...draftInline,
                                    forma_pagamento: e.target
                                      .value as FormaPagamento,
                                  })
                                }
                                className="h-8 rounded-md border border-input bg-card px-2 text-xs"
                              >
                                {(
                                  Object.keys(
                                    FORMA_PAGAMENTO_LABELS
                                  ) as FormaPagamento[]
                                ).map((fp) => (
                                  <option key={fp} value={fp}>
                                    {FORMA_PAGAMENTO_LABELS[fp]}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-3 py-2">
                              <select
                                value={draftInline.status}
                                onChange={(e) =>
                                  setDraftInline({
                                    ...draftInline,
                                    status: e.target.value as StatusLancamento,
                                  })
                                }
                                className="h-8 rounded-md border border-input bg-card px-2 text-xs"
                              >
                                <option value="pago">Liquidado</option>
                                <option value="pendente">Pendente</option>
                              </select>
                            </td>
                            <td className="px-3 py-2 text-right">
                              <Input
                                value={draftInline.valor}
                                onChange={(e) =>
                                  setDraftInline({
                                    ...draftInline,
                                    valor: e.target.value,
                                  })
                                }
                                className="ml-auto h-8 w-28 text-right text-xs tabular-nums"
                              />
                            </td>
                            <td className="px-3 py-2 text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  size="sm"
                                  onClick={() => confirmarEdicaoInline(l)}
                                  className="h-8 px-2.5"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setEditandoId(null);
                                    setDraftInline(null);
                                  }}
                                  className="h-8 px-2"
                                >
                                  Cancelar
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr
                          key={l.id}
                          onDoubleClick={() => {
                            if (podeEditarTela) iniciarEdicaoInline(l);
                          }}
                          className="transition-colors hover:bg-muted/35"
                        >
                          <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-muted-foreground tabular-nums">
                            {formatarDataBR(l.data_lancamento)}
                          </td>
                          <td className="min-w-56 px-4 py-3.5 font-medium text-foreground">
                            {l.descricao}
                            {l.conta_bancaria_nome && (
                              <span className="ml-2 text-[11px] text-muted-foreground">
                                · {l.conta_bancaria_nome}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {l.favorecido || "—"}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span className="inline-block whitespace-nowrap rounded-full bg-secondary px-3 py-1 text-[12.5px] font-medium text-secondary-foreground">
                              {l.categoria_nome}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                            {FORMA_PAGAMENTO_LABELS[l.forma_pagamento]}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                l.status === "pago" ? "success" : "warning"
                              }
                            >
                              {l.status === "pago"
                                ? l.tipo === "receita"
                                  ? "Recebido"
                                  : "Pago"
                                : l.tipo === "receita"
                                  ? "A receber"
                                  : "A pagar"}
                            </Badge>
                          </td>
                          <td
                            className={cn(
                              "whitespace-nowrap px-4 py-3 text-right font-display font-bold tabular-nums",
                              l.tipo === "receita"
                                ? "text-success"
                                : "text-foreground"
                            )}
                          >
                            {l.tipo === "despesa" ? "- " : "+ "}
                            {formatarMoeda(l.valor_centavos)}
                          </td>
                          {podeEditarTela && (
                            <td className="whitespace-nowrap px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                  onClick={() => iniciarEdicaoInline(l)}
                                  aria-label="Editar linha"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                  onClick={() => arquivarComDesfazer(l)}
                                  aria-label="Remover linha (arquivar)"
                                >
                                  <Archive className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-border bg-muted/60 text-sm font-bold">
                    <td
                      colSpan={podeEditarTela ? 5 : 4}
                      className="px-4 py-3 text-xs uppercase tracking-[0.08em] text-muted-foreground"
                    >
                      Totais da visão ({linhasPlanilha.length} linhas)
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-success tabular-nums">
                      + {formatarMoeda(totaisPlanilha.entradas)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">
                      − {formatarMoeda(totaisPlanilha.saidas)}
                    </td>
                    {podeEditarTela && (
                      <td className="px-4 py-3 text-right font-display text-sm tabular-nums">
                        = {formatarMoeda(totaisPlanilha.saldo)}
                      </td>
                    )}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
          {podeEditarTela && (
            <p className="text-xs text-muted-foreground">
              Dica: clique duas vezes em qualquer linha da planilha para editar
              os valores diretamente e recalcular a DRE na hora.
            </p>
          )}
        </TabsContent>

        {/* ABA 2: ENTRADAS X SAÍDAS & CONTAS BANCÁRIAS (Aba ENT X SAI modernizada) */}
        <TabsContent value="ent-sai" className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle>
                  Relatório Final de Entradas —{" "}
                  {formatarCompetenciaExtenso(competencia)}
                </CardTitle>
                <CardDescription>
                  Consolidação automática por forma de recebimento.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {resumoMes.entradasPorForma.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhuma entrada registrada neste mês.
                  </p>
                ) : (
                  resumoMes.entradasPorForma.map((ef) => (
                    <div
                      key={ef.forma}
                      className="flex items-center justify-between border-b border-border/60 pb-2 text-sm"
                    >
                      <span className="font-medium">{ef.label}</span>
                      <span className="font-display font-bold text-success tabular-nums">
                        {formatarMoeda(ef.valorCentavos)}
                      </span>
                    </div>
                  ))
                )}
                <div className="flex items-center justify-between pt-2 font-display text-base font-extrabold">
                  <span>TOTAL FINAL DE ENTRADAS</span>
                  <span className="text-success tabular-nums">
                    {formatarMoeda(resumoMes.totalEntradasCentavos)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  Relatório Final de Saídas —{" "}
                  {formatarCompetenciaExtenso(competencia)}
                </CardTitle>
                <CardDescription>
                  Agrupamento executivo por categoria (RH, Consultoria Labor,
                  Fornecedores, Impostos e Fixas).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {resumoMes.saidasPorCategoria.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhuma saída registrada neste mês.
                  </p>
                ) : (
                  resumoMes.saidasPorCategoria.map((sc) => (
                    <div
                      key={sc.categoriaId}
                      className="flex items-center justify-between border-b border-border/60 pb-2 text-sm"
                    >
                      <span className="font-medium">{sc.nome}</span>
                      <span className="font-display font-bold tabular-nums">
                        {formatarMoeda(sc.valorCentavos)}
                      </span>
                    </div>
                  ))
                )}
                <div className="flex items-center justify-between pt-2 font-display text-base font-extrabold">
                  <span>TOTAL FINAL DE SAÍDAS</span>
                  <span className="tabular-nums">
                    {formatarMoeda(resumoMes.totalSaidasCentavos)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-5">
            {/* Quadro Finalizando o Período */}
            <div className="rounded-3xl bg-surface-forest p-6 text-white shadow-float">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
                Finalizando o Período · {formatarCompetenciaCurta(competencia)}
              </p>
              <div className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between border-b border-white/15 pb-2">
                  <span className="text-white/75">ENTRADAS</span>
                  <span className="font-semibold tabular-nums">
                    {formatarMoeda(resumoMes.totalEntradasCentavos)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/15 pb-2">
                  <span className="text-white/75">SAÍDAS</span>
                  <span className="font-semibold tabular-nums">
                    {formatarMoeda(resumoMes.totalSaidasCentavos)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between pt-2">
                  <span className="font-display text-lg font-extrabold text-gold">
                    SOBRAS DO MÊS
                  </span>
                  <span className="font-display text-2xl font-extrabold tabular-nums">
                    {formatarMoeda(resumoMes.sobrasCentavos)}
                  </span>
                </div>
              </div>
            </div>

            {/* Contas Bancárias da Empresa */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Contas Bancárias e Saldos</CardTitle>
                  <CardDescription>
                    Conciliação por banco e responsável.
                  </CardDescription>
                </div>
                {podeEditarTela && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setModalContaAberto(true)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Conta
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                {resumoMes.contasSaldos.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhuma conta bancária cadastrada para esta empresa.
                  </p>
                ) : (
                  resumoMes.contasSaldos.map((cs) => (
                    <div
                      key={cs.conta.id}
                      className="rounded-2xl border border-border/80 bg-muted/35 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-bold text-foreground">
                            {cs.conta.nome}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {cs.conta.banco}
                            {cs.conta.numero_conta
                              ? ` · Conta ${cs.conta.numero_conta}`
                              : ""}
                            {cs.conta.responsavel
                              ? ` · Resp.: ${cs.conta.responsavel}`
                              : ""}
                          </p>
                        </div>
                        <p className="font-display text-base font-extrabold text-primary tabular-nums">
                          {formatarMoeda(cs.saldoFinalCentavos)}
                        </p>
                      </div>
                      <div className="mt-2.5 flex items-center gap-4 text-[11px] text-muted-foreground tabular-nums">
                        <span>
                          Entradas mês:{" "}
                          <strong className="text-success">
                            +{formatarMoeda(cs.entradasMesCentavos)}
                          </strong>
                        </span>
                        <span>
                          Saídas mês:{" "}
                          <strong className="text-foreground">
                            -{formatarMoeda(cs.saidasMesCentavos)}
                          </strong>
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ABA 3: DRE COMPLETA DE 15 LINHAS */}
        <TabsContent value="dre" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold">
                Demonstração do Resultado do Exercício (DRE)
              </h2>
              <p className="text-xs text-muted-foreground">
                Calculada automaticamente sobre os lançamentos — clique nas
                linhas com seta para abrir o desdobramento por categoria ou
                forma de pagamento.
              </p>
            </div>

            <div className="inline-flex rounded-full border border-border bg-card p-1">
              {(["competencia", "caixa"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRegimeDre(r)}
                  className={cn(
                    "rounded-full px-3.5 py-1 text-xs font-bold transition-colors",
                    regimeDre === r
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {r === "competencia"
                    ? "Regime de Competência"
                    : "Regime de Caixa"}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-island">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1180px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-border bg-muted/60 text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
                    <th className="min-w-72 px-5 py-3.5">Estrutura DRE</th>
                    {dre.meses.map((m) => (
                      <th key={m} className="px-4 py-3.5 text-right">
                        {formatarCompetenciaCurta(m)}
                      </th>
                    ))}
                    <th className="bg-secondary/60 px-5 py-3.5 text-right text-foreground">
                      Acumulado
                    </th>
                    <th className="px-4 py-3.5 text-right">AV %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {dre.linhas.map((linha) => {
                    const temDetalhes =
                      linha.detalhes && linha.detalhes.length > 0;
                    const aberta = !!dreExpandidas[linha.codigo];
                    const ehSubtotal = linha.tipo === "subtotal";
                    const ehResultado = linha.tipo === "resultado";

                    return (
                      <React.Fragment key={linha.codigo}>
                        <tr
                          onClick={() => {
                            if (temDetalhes) {
                              setDreExpandidas((prev) => ({
                                ...prev,
                                [linha.codigo]: !prev[linha.codigo],
                              }));
                            }
                          }}
                          className={cn(
                            temDetalhes && "cursor-pointer hover:bg-muted/35",
                            ehSubtotal && "bg-secondary/45 font-bold",
                            ehResultado &&
                              "bg-surface-forest font-extrabold text-white"
                          )}
                        >
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2">
                              {temDetalhes ? (
                                aberta ? (
                                  <ChevronDown className="h-4 w-4 shrink-0 text-primary" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                                )
                              ) : (
                                <span className="w-4 shrink-0" />
                              )}
                              <span>{linha.titulo}</span>
                            </div>
                          </td>
                          {dre.meses.map((m) => {
                            const val = linha.valoresPorMes[m] ?? 0;
                            return (
                              <td
                                key={m}
                                className={cn(
                                  "whitespace-nowrap px-4 py-3 text-right tabular-nums",
                                  !ehResultado &&
                                    val < 0 &&
                                    "text-muted-foreground",
                                  ehResultado &&
                                    (val >= 0 ? "text-gold" : "text-red-300")
                                )}
                              >
                                {formatarMoeda(val)}
                              </td>
                            );
                          })}
                          <td
                            className={cn(
                              "whitespace-nowrap px-5 py-3 text-right font-display font-bold tabular-nums",
                              !ehResultado && "bg-secondary/35",
                              ehResultado && "text-gold"
                            )}
                          >
                            {formatarMoeda(linha.acumuladoCentavos)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right text-xs tabular-nums">
                            {linha.margemSobRobPct !== null
                              ? `${linha.margemSobRobPct.toFixed(1)}%`
                              : "—"}
                          </td>
                        </tr>

                        {temDetalhes &&
                          aberta &&
                          linha.detalhes?.map((det) => (
                            <tr
                              key={`${linha.codigo}-${det.chave}`}
                              className="bg-muted/20 text-xs text-muted-foreground"
                            >
                              <td className="py-2 pr-4 pl-12">
                                · {det.rotulo}
                              </td>
                              {dre.meses.map((m) => (
                                <td
                                  key={m}
                                  className="whitespace-nowrap px-4 py-2 text-right tabular-nums"
                                >
                                  {formatarMoeda(det.valoresPorMes[m] ?? 0)}
                                </td>
                              ))}
                              <td className="whitespace-nowrap bg-secondary/20 px-5 py-2 text-right font-medium tabular-nums">
                                {formatarMoeda(det.acumuladoCentavos)}
                              </td>
                              <td className="px-4 py-2 text-right">—</td>
                            </tr>
                          ))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* ABA 4: NOTINHAS (VENDAS A PRAZO / CREDIÁRIO) */}
        <TabsContent value="notinhas" className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <Card>
              <CardHeader>
                <CardTitle>Controle de Notinhas (A Prazo x Pagamentos)</CardTitle>
                <CardDescription>
                  Substitui a aba NOTINHAS usada por empresas comerciais para
                  acompanhar vendas anotadas e baixas de clientes.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {podeEditarTela && (
                  <form
                    onSubmit={adicionarNotinha}
                    className="grid gap-2.5 rounded-2xl border border-border bg-muted/35 p-3.5 sm:grid-cols-12"
                  >
                    <Input
                      type="date"
                      value={novaNotinha.data_lancamento}
                      onChange={(e) =>
                        setNovaNotinha({
                          ...novaNotinha,
                          data_lancamento: e.target.value,
                        })
                      }
                      className="sm:col-span-3"
                      required
                    />
                    <Input
                      placeholder="Cliente ou descrição da notinha"
                      value={novaNotinha.cliente_descricao}
                      onChange={(e) =>
                        setNovaNotinha({
                          ...novaNotinha,
                          cliente_descricao: e.target.value,
                        })
                      }
                      className="sm:col-span-4"
                      required
                    />
                    <select
                      value={novaNotinha.tipo}
                      onChange={(e) =>
                        setNovaNotinha({
                          ...novaNotinha,
                          tipo: e.target.value as TipoNotinha,
                        })
                      }
                      className="h-10 rounded-xl border border-input bg-card px-3 text-sm sm:col-span-2"
                    >
                      <option value="a_prazo">A prazo</option>
                      <option value="pagamento">Pagamento</option>
                    </select>
                    <Input
                      placeholder="Valor R$"
                      value={novaNotinha.valor}
                      onChange={(e) =>
                        setNovaNotinha({
                          ...novaNotinha,
                          valor: e.target.value,
                        })
                      }
                      className="sm:col-span-2"
                      required
                    />
                    <Button type="submit" className="sm:col-span-1">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </form>
                )}

                <div className="divide-y divide-border/60">
                  {notinhasEmpresa.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      Nenhuma notinha registrada para esta empresa.
                    </p>
                  ) : (
                    notinhasEmpresa.map((n) => (
                      <div
                        key={n.id}
                        className="flex items-center justify-between py-3 text-sm"
                      >
                        <div>
                          <p className="font-medium text-foreground">
                            {n.cliente_descricao}
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {formatarDataBR(n.data_lancamento)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge
                            variant={
                              n.tipo === "pagamento" ? "success" : "warning"
                            }
                          >
                            {n.tipo === "pagamento" ? "Pagamento" : "A prazo"}
                          </Badge>
                          <span className="font-display font-bold tabular-nums">
                            {formatarMoeda(n.valor_centavos)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle>Saldo em Notinhas</CardTitle>
                <CardDescription>Posição acumulada de crediário.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total vendido a prazo</span>
                  <span className="font-semibold tabular-nums">
                    {formatarMoeda(resumoMes.notinhasResumo.totalAPrazoCentavos)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total já recebido</span>
                  <span className="font-semibold text-success tabular-nums">
                    {formatarMoeda(resumoMes.notinhasResumo.totalPagoCentavos)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-border pt-3">
                  <span className="font-bold">Saldo em aberto a receber</span>
                  <span className="font-display text-xl font-extrabold text-warning tabular-nums">
                    {formatarMoeda(
                      resumoMes.notinhasResumo.saldoEmAbertoCentavos
                    )}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ABA 5: GRÁFICO INTERATIVO DE EVOLUÇÃO */}
        <TabsContent value="graficos">
          <div className="space-y-6">
          <GraficosFinanceiros serie={serieGrafico} competencia={competencia} lancamentos={lancamentosEmpresa} empresa={empresaAtual?.nome ?? "Labor Consultoria"}
            onMes={selecionarCompetencia} />

          </div>
        </TabsContent>
      </Tabs>

      {/* MODAL: NOVO LANÇAMENTO */}
      <Dialog open={modalNovoAberto} onOpenChange={setModalNovoAberto}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {novoLanc.tipo === "receita" ? "Nova Receita" : "Nova Despesa"} —{" "}
              {empresaAtual?.nome}
            </DialogTitle>
            <DialogDescription>
              O lançamento alimenta automaticamente a planilha, o relatório ENT
              x SAI e a DRE.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={salvarNovoLancamento} className="space-y-4">
            {novoLanc.tipo === "receita" && (
              <div className="space-y-1.5">
                <Label htmlFor="receita-contrato">Contrato vinculado (opcional)</Label>
                <select id="receita-contrato" value={novoLanc.contrato_id}
                  onChange={(e) => setNovoLanc({ ...novoLanc, contrato_id: e.target.value })}
                  className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm">
                  <option value="">Sem contrato</option>
                  {contratos.filter((c) => c.empresa_id === empresaId && !c.arquivado_em).map((c) =>
                    <option key={c.id} value={c.id}>{c.tipo_consultoria_nome ?? "Contrato"} · {formatarDataBR(c.data_inicio)}</option>)}
                </select>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Data</Label>
                <Input
                  type="date"
                  value={novoLanc.data_lancamento}
                  onChange={(e) =>
                    setNovoLanc({
                      ...novoLanc,
                      data_lancamento: e.target.value,
                    })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Valor (R$)</Label>
                <Input
                  placeholder="1.250,00"
                  value={novoLanc.valor}
                  onChange={(e) =>
                    setNovoLanc({ ...novoLanc, valor: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Input
                placeholder={
                  novoLanc.tipo === "receita"
                    ? "Ex.: Vendas do dia / Medição de projeto"
                    : "Ex.: Compra de mercadorias / Energia elétrica"
                }
                value={novoLanc.descricao}
                onChange={(e) =>
                  setNovoLanc({ ...novoLanc, descricao: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>
                {novoLanc.tipo === "receita"
                  ? "Cliente / Origem"
                  : "Favorecido / Fornecedor"}
              </Label>
              <Input
                placeholder="Ex.: Casa Dantas Ltda. / Sicoob / Cliente"
                value={novoLanc.favorecido}
                onChange={(e) =>
                  setNovoLanc({ ...novoLanc, favorecido: e.target.value })
                }
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Categoria DRE</Label>
                <select
                  value={novoLanc.categoria_id}
                  onChange={(e) =>
                    setNovoLanc({ ...novoLanc, categoria_id: e.target.value })
                  }
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                >
                  {categorias
                    .filter((c) => c.tipo === novoLanc.tipo)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Forma de pagamento</Label>
                <select
                  value={novoLanc.forma_pagamento}
                  onChange={(e) =>
                    setNovoLanc({
                      ...novoLanc,
                      forma_pagamento: e.target.value as FormaPagamento,
                    })
                  }
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                >
                  {(
                    Object.keys(FORMA_PAGAMENTO_LABELS) as FormaPagamento[]
                  ).map((fp) => (
                    <option key={fp} value={fp}>
                      {FORMA_PAGAMENTO_LABELS[fp]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Conta bancária</Label>
                <select
                  value={novoLanc.conta_bancaria_id}
                  onChange={(e) =>
                    setNovoLanc({
                      ...novoLanc,
                      conta_bancaria_id: e.target.value,
                    })
                  }
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                >
                  <option value="nenhuma">Caixa Geral / Sem conta</option>
                  {contasEmpresa.map((ct) => (
                    <option key={ct.id} value={ct.id}>
                      {ct.nome} ({ct.banco})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Status</Label>
                <select
                  value={novoLanc.status}
                  onChange={(e) =>
                    setNovoLanc({
                      ...novoLanc,
                      status: e.target.value as StatusLancamento,
                    })
                  }
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                >
                  <option value="pago">
                    {novoLanc.tipo === "receita" ? "Recebido" : "Pago"}
                  </option>
                  <option value="pendente">
                    {novoLanc.tipo === "receita" ? "A receber" : "A pagar"}
                  </option>
                </select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setModalNovoAberto(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">Salvar na planilha</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: IMPORTAÇÃO GUIADA DO EXCEL (COLAR CÉLULAS OU CSV) */}
      <Dialog open={modalImportarAberto} onOpenChange={setModalImportarAberto}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Importar Planilha RXD (Colar do Excel ou arquivo CSV)
            </DialogTitle>
            <DialogDescription>
              Copie as linhas da aba RECEITAS ou DESPESAS no Excel (`Ctrl+C`) e
              cole abaixo (`Ctrl+V`), ou envie um CSV. Você confere a prévia
              antes de gravar.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Tipo das linhas</Label>
                <select
                  value={tipoImportacao}
                  onChange={(e) => {
                    const novoTipo = e.target.value as TipoLancamento;
                    setTipoImportacao(novoTipo);
                    const cat = categorias.find((c) => c.tipo === novoTipo);
                    if (cat) setCategoriaImportacaoId(cat.id);
                  }}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                >
                  <option value="receita">Aba RECEITAS (Entradas)</option>
                  <option value="despesa">Aba DESPESAS (Saídas)</option>
                </select>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label>Categoria padrão na DRE</Label>
                <select
                  value={categoriaImportacaoId}
                  onChange={(e) => setCategoriaImportacaoId(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                >
                  {categorias
                    .filter((c) => c.tipo === tipoImportacao)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>Colar células do Excel ou carregar CSV</Label>
                <input
                  type="file"
                  accept=".csv,.tsv,.txt"
                  onChange={handleUploadCsvArquivo}
                  className="text-xs text-muted-foreground file:mr-2 file:rounded-full file:border-0 file:bg-secondary file:px-3 file:py-1 file:text-xs file:font-semibold"
                />
              </div>
              <textarea
                rows={5}
                value={textoImportacao}
                onChange={(e) => setTextoImportacao(e.target.value)}
                placeholder={
                  "Exemplo (copie direto do Excel):\nDATA\tDESCRIÇÃO\tFAVORECIDO\tVALOR\tFORMA DE PAG.\n05/12/2026\tCompras insumos\tCasa Dantas\t1.450,00\tPIX"
                }
                className="w-full rounded-2xl border border-input bg-muted/30 p-3 font-mono text-xs outline-none focus:border-primary"
              />
            </div>

            {previewImportacao.length > 0 && (
              <div className="max-h-52 overflow-y-auto rounded-2xl border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/60 font-bold text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Data</th>
                      <th className="px-3 py-2">Descrição</th>
                      <th className="px-3 py-2">Favorecido</th>
                      <th className="px-3 py-2 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {previewImportacao.map((p) => (
                      <tr key={p.indiceLinha}>
                        <td className="px-3 py-1.5">
                          {p.valida ? (
                            <Badge variant="success">OK</Badge>
                          ) : (
                            <Badge variant="destructive">{p.erro}</Badge>
                          )}
                        </td>
                        <td className="px-3 py-1.5 tabular-nums">
                          {formatarDataBR(p.data_lancamento)}
                        </td>
                        <td className="px-3 py-1.5">{p.descricao}</td>
                        <td className="px-3 py-1.5">{p.favorecido || "—"}</td>
                        <td className="px-3 py-1.5 text-right font-semibold tabular-nums">
                          {formatarMoeda(p.valor_centavos)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setModalImportarAberto(false)}
            >
              Cancelar
            </Button>
            <Button
              onClick={confirmarImportacaoLote}
              disabled={!previewImportacao.some((p) => p.valida)}
            >
              Confirmar importação (
              {previewImportacao.filter((p) => p.valida).length} válidas)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL: NOVA CONTA BANCÁRIA */}
      <Dialog open={modalContaAberto} onOpenChange={setModalContaAberto}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nova Conta Bancária — {empresaAtual?.nome}</DialogTitle>
            <DialogDescription>
              Aparece na conciliação lateral do relatório Entradas x Saídas.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={salvarNovaConta} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Identificação da conta</Label>
              <Input
                placeholder="Ex.: Conta César Sicoob"
                value={novaConta.nome}
                onChange={(e) =>
                  setNovaConta({ ...novaConta, nome: e.target.value })
                }
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Banco</Label>
                <Input
                  placeholder="Ex.: Sicoob / Nubank"
                  value={novaConta.banco}
                  onChange={(e) =>
                    setNovaConta({ ...novaConta, banco: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Nº da Conta</Label>
                <Input
                  placeholder="Ex.: 30.872-2"
                  value={novaConta.numero_conta}
                  onChange={(e) =>
                    setNovaConta({ ...novaConta, numero_conta: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Responsável</Label>
                <Input
                  placeholder="Ex.: César / Júnior"
                  value={novaConta.responsavel}
                  onChange={(e) =>
                    setNovaConta({ ...novaConta, responsavel: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Saldo inicial (R$)</Label>
                <Input
                  placeholder="0,00"
                  value={novaConta.saldo_inicial}
                  onChange={(e) =>
                    setNovaConta({
                      ...novaConta,
                      saldo_inicial: e.target.value,
                    })
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setModalContaAberto(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">Adicionar conta</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
