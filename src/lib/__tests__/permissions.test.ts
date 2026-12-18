import { describe, expect, it } from "vitest";
import {
  podeEditarDados,
  podeExcluirDefinitivamente,
  podeGerenciarUsuarios,
  podeVerAuditoria,
} from "@/lib/permissions";

describe("matriz de permissões por perfil", () => {
  it("concede acesso total ao administrador", () => {
    expect(podeGerenciarUsuarios("admin")).toBe(true);
    expect(podeVerAuditoria("admin")).toBe(true);
    expect(podeEditarDados("admin")).toBe(true);
    expect(podeExcluirDefinitivamente("admin")).toBe(true);
  });

  it("permite edição ao assistente sem gerenciar usuários ou excluir definitivamente", () => {
    expect(podeGerenciarUsuarios("assistente")).toBe(false);
    expect(podeVerAuditoria("assistente")).toBe(false);
    expect(podeEditarDados("assistente")).toBe(true);
    expect(podeExcluirDefinitivamente("assistente")).toBe(false);
  });

  it("restringe perfil somente leitura e nulos", () => {
    expect(podeGerenciarUsuarios("leitura")).toBe(false);
    expect(podeVerAuditoria("leitura")).toBe(false);
    expect(podeEditarDados("leitura")).toBe(false);
    expect(podeExcluirDefinitivamente("leitura")).toBe(false);
    expect(podeEditarDados(null)).toBe(false);
  });
});
