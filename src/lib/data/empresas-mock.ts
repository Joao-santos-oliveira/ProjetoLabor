import type {
  AuditLog,
  ContratoComEmpresa,
  EmpresaComRelacoes,
  TipoConsultoria,
} from "@/types/database";

export const MOCK_TIPOS_CONSULTORIA: TipoConsultoria[] = [
  {
    id: "tipo-1",
    nome: "Gestão Empresarial",
    descricao: "Acompanhamento estratégico, processos e indicadores gerenciais.",
    criado_em: "2026-12-01T10:00:00.000Z",
    atualizado_em: "2026-12-01T10:00:00.000Z",
    arquivado_em: null,
  },
  {
    id: "tipo-2",
    nome: "Financeira & DRE",
    descricao: "Organização de receitas, despesas, planilha RXD e fechamento de DRE.",
    criado_em: "2026-12-01T10:00:00.000Z",
    atualizado_em: "2026-12-01T10:00:00.000Z",
    arquivado_em: null,
  },
  {
    id: "tipo-3",
    nome: "RH & Recrutamento",
    descricao: "Seleção de talentos, controle de ponto, folha e rotinas de pessoal.",
    criado_em: "2026-12-01T10:00:00.000Z",
    atualizado_em: "2026-12-01T10:00:00.000Z",
    arquivado_em: null,
  },
  {
    id: "tipo-4",
    nome: "Consultoria Completa",
    descricao: "Pacote integrado de gestão, financeiro e recursos humanos.",
    criado_em: "2026-12-01T10:00:00.000Z",
    atualizado_em: "2026-12-01T10:00:00.000Z",
    arquivado_em: null,
  },
];

export function getMockEmpresas(): EmpresaComRelacoes[] {
  return [
    {
      id: "emp-1",
      nome: "Empresa 1 — Hortifruti e Mercearia",
      proprietario: "Proprietário a informar",
      endereco: "Endereço a informar",
      documento: "11222333000181",
      tipo_consultoria_id: "tipo-2",
      tipo_consultoria_nome: "Financeira & DRE",
      status: "ativa",
      contratos_ativos: 1,
      proximo_vencimento: "2026-12-31",
      criado_em: "2026-01-02T10:00:00.000Z",
      atualizado_em: "2026-12-09T14:30:00.000Z",
      arquivado_em: null,
    },
    {
      id: "emp-2",
      nome: "Empresa 2 — Pousada e Fazenda",
      proprietario: "César e Júnior",
      endereco: "Endereço a informar",
      documento: "52998224725",
      tipo_consultoria_id: "tipo-2",
      tipo_consultoria_nome: "Financeira & DRE",
      status: "ativa",
      contratos_ativos: 1,
      proximo_vencimento: "2026-12-31",
      criado_em: "2026-01-02T09:15:00.000Z",
      atualizado_em: "2026-12-10T11:00:00.000Z",
      arquivado_em: null,
    },
  ];
}

export function getMockContratos(): ContratoComEmpresa[] {
  return [
    {
      id: "ctr-1",
      empresa_id: "emp-1",
      empresa_nome: "Empresa 1 — Hortifruti e Mercearia",
      tipo_consultoria_id: "tipo-2",
      tipo_consultoria_nome: "Financeira & DRE",
      data_inicio: "2026-01-01",
      data_fim: "2026-12-31",
      valor_centavos: 0,
      status: "ativo",
      arquivo_url: null,
      observacao:
        "Valor mensal a confirmar com o Sr. Hilton. Fluxo de caixa, notinhas e DRE.",
      criado_em: "2026-01-02T10:30:00.000Z",
      atualizado_em: "2026-12-09T14:30:00.000Z",
      arquivado_em: null,
    },
    {
      id: "ctr-2",
      empresa_id: "emp-2",
      empresa_nome: "Empresa 2 — Pousada e Fazenda",
      tipo_consultoria_id: "tipo-2",
      tipo_consultoria_nome: "Financeira & DRE",
      data_inicio: "2026-01-01",
      data_fim: "2026-12-31",
      valor_centavos: 0,
      status: "ativo",
      arquivo_url: null,
      observacao:
        "Valor mensal a confirmar com o Sr. Hilton. Contas Sicoob e Nubank, ENT x SAI e DRE.",
      criado_em: "2026-01-02T09:30:00.000Z",
      atualizado_em: "2026-12-10T11:00:00.000Z",
      arquivado_em: null,
    },
  ];
}
export function getMockHistoricoEmpresa(empresaId: string): AuditLog[] {
  return [
    {
      id: `log-${empresaId}-1`,
      user_id: "00000000-0000-0000-0000-000000000001",
      tabela: "empresas",
      registro_id: empresaId,
      acao: "INSERT",
      antes: null,
      depois: { status: "ativa", observacao: "Cadastro inicial na Labor" },
      criado_em: "2026-01-15T10:00:00.000Z",
    },
    {
      id: `log-${empresaId}-2`,
      user_id: "00000000-0000-0000-0000-000000000001",
      tabela: "contratos",
      registro_id: empresaId,
      acao: "UPDATE",
      antes: { status: "ativo" },
      depois: { status: "renovado", nota: "Contrato renovado para novo ciclo" },
      criado_em: "2026-11-20T14:30:00.000Z",
    },
  ];
}


