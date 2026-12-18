import {
  LayoutDashboard,
  Building2,
  FileSignature,
  Wallet,
  FileText,
  Users,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavGrupo = "visao" | "operacao" | "sistema";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  grupo: NavGrupo;
  fase?: string;
  descricao: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Visão Geral",
    href: "/",
    icon: LayoutDashboard,
    grupo: "visao",
    descricao: "Indicadores gerais, alertas de contratos e progresso do sistema",
  },
  {
    label: "Empresas",
    href: "/empresas",
    icon: Building2,
    grupo: "operacao",
    fase: "Fase 2",
    descricao: "Cadastro de empresas atendidas, proprietários, CNPJ/CPF e status",
  },
  {
    label: "Contratos",
    href: "/contratos",
    icon: FileSignature,
    grupo: "operacao",
    fase: "Fase 2",
    descricao: "Vigências, renovações e alertas de vencimento",
  },
  {
    label: "Financeiro",
    href: "/financeiro",
    icon: Wallet,
    grupo: "operacao",
    fase: "Fase 3",
    descricao: "Lançamentos, importação da planilha RXD, DRE e gráficos",
  },
  {
    label: "Documentos",
    href: "/documentos",
    icon: FileText,
    grupo: "operacao",
    fase: "Fase 4",
    descricao: "Recibos, relatório final em PDF e exportação Excel",
  },
  {
    label: "RH",
    href: "/rh",
    icon: Users,
    grupo: "operacao",
    fase: "Fase 5",
    descricao: "Colaboradores, controle de ponto e cálculo de 13º e férias",
  },
  {
    label: "Configurações",
    href: "/configuracoes",
    icon: Settings,
    grupo: "sistema",
    descricao: "Meu perfil, 2FA, usuários, permissões, auditoria e aparência",
  },
];
