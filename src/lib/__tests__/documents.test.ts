import { describe, expect, it } from "vitest";
import {
  formatarCNPJ,
  formatarCPF,
  formatarDocumento,
  limparDocumento,
  validarCNPJ,
  validarCPF,
  validarDocumento,
} from "@/lib/documents";

describe("documents helpers (CPF e CNPJ)", () => {
  it("limpa caracteres não numéricos", () => {
    expect(limparDocumento("12.345.678/0001-95")).toBe("12345678000195");
    expect(limparDocumento("529.982.247-25")).toBe("52998224725");
  });

  it("valida CPFs válidos e rejeita inválidos", () => {
    expect(validarCPF("52998224725")).toBe(true);
    expect(validarCPF("529.982.247-25")).toBe(true);
    expect(validarCPF("11111111111")).toBe(false);
    expect(validarCPF("52998224726")).toBe(false);
    expect(validarCPF("123")).toBe(false);
  });

  it("valida CNPJs válidos e rejeita inválidos", () => {
    expect(validarCNPJ("11222333000181")).toBe(true);
    expect(validarCNPJ("11.222.333/0001-81")).toBe(true);
    expect(validarCNPJ("00000000000000")).toBe(false);
    expect(validarCNPJ("11222333000182")).toBe(false);
  });

  it("identifica automaticamente CPF ou CNPJ em validarDocumento e formatarDocumento", () => {
    expect(validarDocumento("529.982.247-25")).toBe(true);
    expect(validarDocumento("11.222.333/0001-81")).toBe(true);
    expect(validarDocumento("123456")).toBe(false);

    expect(formatarCPF("52998224725")).toBe("529.982.247-25");
    expect(formatarCNPJ("11222333000181")).toBe("11.222.333/0001-81");
    expect(formatarDocumento("52998224725")).toBe("529.982.247-25");
    expect(formatarDocumento("11222333000181")).toBe("11.222.333/0001-81");
  });
});
