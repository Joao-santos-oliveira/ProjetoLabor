export type PapelUsuario = "admin" | "assistente" | "leitura";

export type AuditAcao =
  | "INSERT"
  | "UPDATE"
  | "ARCHIVE"
  | "RESTORE"
  | "DELETE"
  | "LOGIN"
  | "VIEW_SENSITIVE";

export type StatusEmpresa = "ativa" | "encerrada";
export type StatusContrato = "ativo" | "encerrado" | "renovado";

export type TipoLancamento = "receita" | "despesa";

export type GrupoDre =
  | "receita_bruta"
  | "imposto_receita"
  | "deducao_receita"
  | "custo_operacional"
  | "despesa_operacional"
  | "depreciacao"
  | "receita_financeira"
  | "despesa_financeira"
  | "tributo_lucro";

export type FormaPagamento =
  | "pix"
  | "dinheiro"
  | "cartao_credito"
  | "cartao_debito"
  | "boleto"
  | "cheque"
  | "deposito"
  | "notinha"
  | "outro";

export type StatusLancamento = "pago" | "pendente";
export type TipoNotinha = "a_prazo" | "pagamento";
export type StatusColaborador = "ativo" | "afastado" | "desligado";

export interface TimestampColumns {
  criado_em: string;
  atualizado_em: string;
  arquivado_em: string | null;
}

export interface Perfil extends TimestampColumns {
  id: string;
  user_id: string;
  nome: string;
  email: string;
  papel: PapelUsuario;
  ativo: boolean;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  tabela: string;
  registro_id: string | null;
  acao: AuditAcao;
  antes: Record<string, unknown> | null;
  depois: Record<string, unknown> | null;
  criado_em: string;
}

export interface TipoConsultoria extends TimestampColumns {
  id: string;
  nome: string;
  descricao: string | null;
}

export interface Empresa extends TimestampColumns {
  competencias_financeiras?: string[] | null;
  competencias_arquivadas?: Record<string, string> | null;
  configuracao_financeira?: import("@/lib/configuracao-financeira").ConfiguracaoFinanceira | null;
  id: string;
  nome: string;
  proprietario: string;
  endereco: string;
  documento: string;
  tipo_consultoria_id: string | null;
  status: StatusEmpresa;
}

export interface Contrato extends TimestampColumns {
  id: string;
  empresa_id: string;
  tipo_consultoria_id: string | null;
  data_inicio: string;
  data_fim: string;
  valor_centavos: number;
  status: StatusContrato;
  arquivo_url: string | null;
  observacao: string | null;
  obrigacoes?: string | null;
}

export interface EmpresaComRelacoes extends Empresa {
  tipo_consultoria_nome: string | null;
  contratos_ativos: number;
  proximo_vencimento: string | null;
}

export interface ContratoComEmpresa extends Contrato {
  empresa_nome: string;
  tipo_consultoria_nome: string | null;
}

// -----------------------------------------------------------------------------
// Fase 3 — Financeiro, Planilhas e DRE
// -----------------------------------------------------------------------------
export interface Categoria extends TimestampColumns {
  id: string;
  nome: string;
  tipo: TipoLancamento;
  grupo_dre: GrupoDre;
  padrao: boolean;
}

export interface ContaBancaria extends TimestampColumns {
  id: string;
  empresa_id: string;
  nome: string;
  banco: string;
  numero_conta: string;
  responsavel: string;
  saldo_inicial_centavos: number;
}

export interface Lancamento extends TimestampColumns {
  id: string;
  empresa_id: string;
  categoria_id: string;
  contrato_id?: string | null;
  conta_bancaria_id: string | null;
  tipo: TipoLancamento;
  data_lancamento: string;
  competencia: string; // YYYY-MM
  descricao: string;
  favorecido: string;
  valor_centavos: number;
  forma_pagamento: FormaPagamento;
  status: StatusLancamento;
  parcela: string | null;
  observacao: string | null;
}

export interface LancamentoComRelacoes extends Lancamento {
  categoria_nome: string;
  grupo_dre: GrupoDre;
  conta_bancaria_nome: string | null;
}

export interface Notinha extends TimestampColumns {
  id: string;
  empresa_id: string;
  data_lancamento: string;
  competencia: string; // YYYY-MM
  cliente_descricao: string;
  tipo: TipoNotinha;
  valor_centavos: number;
  observacao: string | null;
}

// -----------------------------------------------------------------------------
// Fase 4 — Documentos (Recibos e Relatório Final)
// -----------------------------------------------------------------------------
export interface Recibo extends TimestampColumns {
  id: string;
  empresa_id: string;
  colaborador_id: string | null;
  numero: number;
  pagador_recebedor: string;
  referente_a: string;
  valor_centavos: number;
  data_emissao: string;
  forma_pagamento: string;
  pdf_url: string | null;
  observacao: string | null;
}

export interface ReciboComEmpresa extends Recibo {
  empresa_nome: string;
  colaborador_nome: string | null;
}

export interface Relatorio extends TimestampColumns {
  id: string;
  empresa_id: string;
  titulo: string;
  periodo_inicio: string;
  periodo_fim: string;
  resumo_json: Record<string, unknown>;
  pdf_url: string | null;
}

// -----------------------------------------------------------------------------
// Fase 5 — RH (Colaboradores e Controle de Ponto)
// -----------------------------------------------------------------------------
export interface Colaborador extends TimestampColumns {
  id: string;
  empresa_id: string;
  nome: string;
  cargo: string;
  documento: string | null;
  salario_base_centavos: number;
  data_admissao: string;
  data_demissao: string | null;
  status: StatusColaborador;
}

export interface ColaboradorComEmpresa extends Colaborador {
  empresa_nome: string;
}

export interface RegistroPonto extends TimestampColumns {
  id: string;
  colaborador_id: string;
  data: string;
  entrada: string | null;
  intervalo_inicio: string | null;
  intervalo_fim: string | null;
  saida: string | null;
  faltou: boolean;
  justificada: boolean;
  observacao: string | null;
}
