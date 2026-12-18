import { formatarDocumento } from "@/lib/documents";
import type { EmpresaComRelacoes, StatusContrato } from "@/types/database";

export type AlertaContrato =
  | "vencido"
  | "critico"
  | "atencao"
  | "regular"
  | "encerrado";

/**
 * Calcula quantos dias faltam até `dataFim` (YYYY-MM-DD) a partir da data de referência.
 * Retorna número negativo se já venceu.
 */
export function diasParaVencimento(
  dataFim: string,
  referencia: Date = new Date()
): number {
  const [ano, mes, dia] = dataFim.split("-").map(Number);
  if (!ano || !mes || !dia) return 0;

  const alvo = Date.UTC(ano, mes - 1, dia);
  const hoje = Date.UTC(
    referencia.getFullYear(),
    referencia.getMonth(),
    referencia.getDate()
  );

  return Math.round((alvo - hoje) / (1000 * 60 * 60 * 24));
}

/**
 * Classifica o nível de alerta de vencimento de um contrato.
 * Padrão: crítico <= 15 dias, atenção <= 30 dias.
 */
export function classificarAlertaContrato(
  status: StatusContrato,
  dataFim: string,
  referencia: Date = new Date()
): AlertaContrato {
  if (status !== "ativo") return "encerrado";
  const dias = diasParaVencimento(dataFim, referencia);
  if (dias < 0) return "vencido";
  if (dias <= 15) return "critico";
  if (dias <= 30) return "atencao";
  return "regular";
}

/**
 * Calcula percentual decorrido da vigência do contrato (0 a 100).
 */
export function progressoVigencia(
  dataInicio: string,
  dataFim: string,
  referencia: Date = new Date()
): number {
  const [ai, mi, di] = dataInicio.split("-").map(Number);
  const [af, mf, df] = dataFim.split("-").map(Number);
  if (!ai || !af) return 0;

  const inicio = Date.UTC(ai, mi - 1, di);
  const fim = Date.UTC(af, mf - 1, df);
  const hoje = Date.UTC(
    referencia.getFullYear(),
    referencia.getMonth(),
    referencia.getDate()
  );

  if (fim <= inicio) return 100;
  const pct = ((hoje - inicio) / (fim - inicio)) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export function formatarDataBR(isoDate: string): string {
  const [ano, mes, dia] = isoDate.split("-");
  if (!ano || !mes || !dia) return isoDate;
  return `${dia}/${mes}/${ano}`;
}

function escaparCsv(valor: string): string {
  const limpo = valor.replace(/"/g, '""');
  return `"${limpo}"`;
}

/**
 * Gera conteúdo CSV (com BOM UTF-8 para abrir corretamente no Excel em português).
 */
export function gerarCsvEmpresas(empresas: EmpresaComRelacoes[]): string {
  const cabecalho = [
    "Empresa",
    "Proprietário",
    "CNPJ/CPF",
    "Tipo de Consultoria",
    "Status",
    "Endereço",
    "Contratos Ativos",
  ];

  const linhas = empresas.map((e) => [
    escaparCsv(e.nome),
    escaparCsv(e.proprietario),
    escaparCsv(formatarDocumento(e.documento)),
    escaparCsv(e.tipo_consultoria_nome ?? "Não definido"),
    escaparCsv(e.status === "ativa" ? "Ativa" : "Encerrada"),
    escaparCsv(e.endereco || ""),
    String(e.contratos_ativos),
  ]);

  return "\uFEFF" + [cabecalho.join(";"), ...linhas.map((l) => l.join(";"))].join("\r\n");
}


export function resumirRecebimentosContrato(
  contratoId: string,
  lancamentos: { contrato_id?: string | null; tipo: string; status: string; arquivado_em: string | null; valor_centavos: number }[]
) {
  return lancamentos.reduce((resumo, lancamento) => {
    if (lancamento.contrato_id !== contratoId || lancamento.tipo !== "receita" || lancamento.arquivado_em) return resumo;
    if (lancamento.status === "pago") resumo.recebido += lancamento.valor_centavos;
    if (lancamento.status === "pendente") resumo.aReceber += lancamento.valor_centavos;
    return resumo;
  }, { recebido: 0, aReceber: 0 });
}

export function dataVigenciaValida(data: string, inicio: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || data < inicio) return false;
  const dataObj = new Date(data + "T00:00:00Z");
  return !Number.isNaN(dataObj.getTime()) && dataObj.toISOString().slice(0, 10) === data;
}
