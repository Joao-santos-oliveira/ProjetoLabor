import { describe, expect, it } from "vitest";
import {
  convidarUsuarioSchema,
  definirSenhaSchema,
  loginSchema,
  totpSchema,
} from "@/lib/validators/auth";

describe("validadores Zod de autenticação e perfis", () => {
  it("valida login com e-mail e senha", () => {
    expect(
      loginSchema.safeParse({
        email: "admin@labor.com.br",
        password: "segredo123",
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: "invalido",
        password: "123",
      }).success
    ).toBe(false);
  });

  it("exige exatamente 6 dígitos numéricos no código 2FA", () => {
    expect(totpSchema.safeParse({ code: "123456" }).success).toBe(true);
    expect(totpSchema.safeParse({ code: "12345" }).success).toBe(false);
    expect(totpSchema.safeParse({ code: "12a456" }).success).toBe(false);
  });

  it("valida confirmação de nova senha", () => {
    expect(
      definirSenhaSchema.safeParse({
        password: "NovaSenhaForte123",
        confirmPassword: "NovaSenhaForte123",
      }).success
    ).toBe(true);

    expect(
      definirSenhaSchema.safeParse({
        password: "NovaSenhaForte123",
        confirmPassword: "OutraSenha",
      }).success
    ).toBe(false);
  });

  it("valida dados do convite de usuário", () => {
    const ok = convidarUsuarioSchema.safeParse({
      nome: "Maria Oliveira",
      email: "MARIA@labor.com.br",
      papel: "assistente",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.email).toBe("maria@labor.com.br");
    }

    expect(
      convidarUsuarioSchema.safeParse({
        nome: "A",
        email: "maria@labor.com.br",
        papel: "superadmin",
      }).success
    ).toBe(false);
  });
});
