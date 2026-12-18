import { describe, expect, it } from "vitest";
import {
  calcularDecimoTerceiro,
  calcularFerias,
  calcularMinutosTrabalhadosDia,
  formatarMinutosComoHoras,
  obterDireitoDiasFeriasClt,
} from "@/lib/rh";

describe("Motor Trabalhista CLT (Ponto, 13º Salário e Férias)", () => {
  it("calcula horas líquidas descontando o intervalo de almoço", () => {
    const minutos = calcularMinutosTrabalhadosDia({
      entrada: "08:00",
      intervalo_inicio: "12:00",
      intervalo_fim: "13:15",
      saida: "18:00",
      faltou: false,
    });

    // 10h brutas - 1h15 intervalo = 8h45 = 525 minutos
    expect(minutos).toBe(525);
    expect(formatarMinutosComoHoras(minutos)).toBe("08h45");
  });

  it("calcula 13º salário proporcional em avos com 1ª e 2ª parcelas", () => {
    const calc = calcularDecimoTerceiro({
      salarioBaseCentavos: 360000, // R$ 3.600,00
      mesesTrabalhados: 8, // 8/12 = R$ 2.400,00 bruto
      mediaVariaveisCentavos: 0,
    });

    expect(calc.avosConsiderados).toBe(8);
    expect(calc.brutoIntegralCentavos).toBe(240000);
    expect(calc.primeiraParcelaCentavos).toBe(120000);
    expect(calc.inssEstimadoCentavos).toBeGreaterThan(0);
    expect(calc.totalLiquidoEstimadoCentavos).toBe(
      240000 - calc.inssEstimadoCentavos
    );
  });

  it("aplica redução de dias de férias por faltas injustificadas (Art. 130 CLT)", () => {
    expect(obterDireitoDiasFeriasClt(0)).toBe(30);
    expect(obterDireitoDiasFeriasClt(5)).toBe(30);
    expect(obterDireitoDiasFeriasClt(8)).toBe(24);
    expect(obterDireitoDiasFeriasClt(18)).toBe(18);
    expect(obterDireitoDiasFeriasClt(28)).toBe(12);
    expect(obterDireitoDiasFeriasClt(35)).toBe(0);
  });

  it("calcula férias integrais + 1/3 constitucional e abono pecuniário de 10 dias", () => {
    const semAbono = calcularFerias({
      salarioBaseCentavos: 300000, // R$ 3.000,00
      faltasInjustificadasPeriodo: 2,
      venderUmTercoAbono: false,
    });

    expect(semAbono.diasGozoEfetivo).toBe(30);
    expect(semAbono.valorFeriasGozoCentavos).toBe(300000);
    expect(semAbono.tercoConstitucionalCentavos).toBe(100000);
    expect(semAbono.brutoTotalCentavos).toBe(400000);

    const comAbono = calcularFerias({
      salarioBaseCentavos: 300000,
      faltasInjustificadasPeriodo: 0,
      venderUmTercoAbono: true,
    });

    expect(comAbono.diasGozoEfetivo).toBe(20);
    expect(comAbono.diasAbonoVendidos).toBe(10);
    expect(comAbono.valorFeriasGozoCentavos).toBe(200000);
    expect(comAbono.valorAbonoPecuniarioCentavos).toBe(100000);
    // O líquido das férias com abono é maior pois o abono pecuniário + 1/3 são isentos de INSS
    expect(comAbono.liquidoEstimadoCentavos).toBeGreaterThan(
      semAbono.liquidoEstimadoCentavos
    );
  });
});
