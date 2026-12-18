import type { PapelUsuario } from "@/types/database";

export const PAPEL_LABELS: Record<PapelUsuario, string> = {
  admin: "Administrador",
  assistente: "Assistente",
  leitura: "Somente leitura",
};

export const PAPEL_DESCRICOES: Record<PapelUsuario, string> = {
  admin:
    "Acesso completo, incluindo gestão de usuários, exclusão definitiva e histórico de auditoria.",
  assistente:
    "Pode cadastrar e editar empresas, contratos, lançamentos e RH; não gerencia usuários.",
  leitura: "Visualiza dados e relatórios, sem permissão para criar ou editar.",
};

export function podeGerenciarUsuarios(papel: PapelUsuario | null | undefined): boolean {
  return papel === "admin";
}

export function podeVerAuditoria(papel: PapelUsuario | null | undefined): boolean {
  return papel === "admin";
}

export function podeEditarDados(papel: PapelUsuario | null | undefined): boolean {
  return papel === "admin" || papel === "assistente";
}

export function podeExcluirDefinitivamente(
  papel: PapelUsuario | null | undefined
): boolean {
  return papel === "admin";
}
