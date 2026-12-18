import { describe, expect, it } from "vitest";
import {
  centavosParaReais,
  formatarMoeda,
  parseMoedaInput,
  reaisParaCentavos,
} from "@/lib/money";

describe("money helpers (centavos inteiros)", () => {
  it("converte reais para centavos sem erro de ponto flutuante", () => {
    expect(reaisParaCentavos(0.1 + 0.2)).toBe(30);
    expect(reaisParaCentavos(19.99)).toBe(1999);
    expect(reaisParaCentavos(1250.5)).toBe(125050);
    expect(reaisParaCentavos(-45.12)).toBe(-4512);
  });

  it("converte centavos para reais", () => {
    expect(centavosParaReais(1999)).toBe(19.99);
    expect(centavosParaReais(0)).toBe(0);
    expect(centavosParaReais(-500)).toBe(-5);
  });

  it("formata moeda em BRL corretamente", () => {
    const normalizar = (s: string) => s.replace(/\u00a0/g, " ");
    expect(normalizar(formatarMoeda(0))).toBe("R$ 0,00");
    expect(normalizar(formatarMoeda(125050))).toBe("R$ 1.250,50");
    expect(normalizar(formatarMoeda(-990))).toBe("-R$ 9,90");
  });

  it("faz parsing de entradas em formato brasileiro e americano", () => {
    expect(parseMoedaInput("1.250,50")).toBe(125050);
    expect(parseMoedaInput("R$ 300,00")).toBe(30000);
    expect(parseMoedaInput("45.20")).toBe(4520);
    expect(parseMoedaInput("1.000")).toBe(100000);
    expect(parseMoedaInput("-120,35")).toBe(-12035);
    expect(parseMoedaInput("")).toBeNull();
    expect(parseMoedaInput("abc")).toBeNull();
  });

  it("rejeita valores não finitos", () => {
    expect(() => reaisParaCentavos(Number.NaN)).toThrow();
    expect(() => centavosParaReais(Number.POSITIVE_INFINITY)).toThrow();
  });
});
