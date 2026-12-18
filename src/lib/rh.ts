import type { RegistroPonto } from "@/types/database";

function horaParaMinutos(hhmm: string | null | undefined): number | null {
  if (!hhmm) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Calcula o total de minutos líquidos trabalhados em um dia de ponto,
 * descontando o intervalo intrajornada (almoço).
 */
export function calcularMinutosTrabalhadosDia(ponto: {
  entrada: string | null;
  intervalo_inicio: string | null;
  intervalo_fim: string | null;
  saida: string | null;
  faltou?: boolean;
}): number {
  if (ponto.faltou) return 0;
  const ent = horaParaMinutos(ponto.entrada);
  const sai = horaParaMinutos(ponto.saida);
  if (ent === null || sai === null || sai <= ent) return 0;

  let bruto = sai - ent;
  const intIni = horaParaMinutos(ponto.intervalo_inicio);
  const intFim = horaParaMinutos(ponto.intervalo_fim);
  if (intIni !== null && intFim !== null && intFim > intIni) {
    bruto -= intFim - intIni;
  }

  return Math.max(0, bruto);
}

export function formatarMinutosComoHoras(totalMinutos: number): string {
  const sinal = totalMinutos < 0 ? "-" : "";
  const abs = Math.abs(Math.round(totalMinutos));
  const horas = Math.floor(abs / 60);
  const mins = abs % 60;
  return `${sinal}${String(horas).padStart(2, "0")}h${String(mins).padStart(2, "0")}`;
}

export function resumirFolhaPonto(registros: RegistroPonto[]): {
  diasRegistrados: number;
  totalMinutosTrabalhados: number;
  faltasInjustificadas: number;
  faltasJustificadas: number;
} {
  let diasRegistrados = 0;
  let totalMinutosTrabalhados = 0;
  let faltasInjustificadas = 0;
  let faltasJustificadas = 0;

  for (const r of registros) {
    if (r.arquivado_em !== null) continue;
    diasRegistrados++;
    if (r.faltou) {
      if (r.justificada) faltasJustificadas++;
      else faltasInjustificadas++;
    } else {
      totalMinutosTrabalhados += calcularMinutosTrabalhadosDia(r);
    }
  }

  return {
    diasRegistrados,
    totalMinutosTrabalhados,
    faltasInjustificadas,
    faltasJustificadas,
  };
}

/**
 * Estimativa progressiva de INSS (tabela referencial CLT em centavos).
 * Exibida sempre com aviso de conferência final pelo contador responsável.
 */
export function estimarInssProgressivoCentavos(baseCentavos: number): number {
  if (baseCentavos <= 0) return 0;

  // Faixas referenciais em centavos:
  // 7,5% até R$ 1.518,00 | 9% até R$ 2.793,88 | 12% até R$ 4.190,83 | 14% até R$ 8.157,41
  const faixas = [
    { limite: 151800, aliquota: 0.075 },
    { limite: 279388, aliquota: 0.09 },
    { limite: 419083, aliquota: 0.12 },
    { limite: 815741, aliquota: 0.14 },
  ];

  let anterior = 0;
  let desconto = 0;

  for (const f of faixas) {
    if (baseCentavos <= anterior) break;
    const tributavel = Math.min(baseCentavos, f.limite) - anterior;
    if (tributavel > 0) {
      desconto += tributavel * f.aliquota;
    }
    anterior = f.limite;
  }

  return Math.round(desconto);
}

// -----------------------------------------------------------------------------
// Cálculo de 13º Salário (CLT — regra de avos 1/12 por mês com >= 15 dias)
// -----------------------------------------------------------------------------
export interface ResultadoDecimoTerceiro {
  avosConsiderados: number;
  remuneracaoBaseCalculoCentavos: number;
  brutoIntegralCentavos: number;
  primeiraParcelaCentavos: number;
  inssEstimadoCentavos: number;
  segundaParcelaLiquidaCentavos: number;
  totalLiquidoEstimadoCentavos: number;
}

export function calcularDecimoTerceiro(params: {
  salarioBaseCentavos: number;
  mesesTrabalhados: number; // 1 a 12 (meses com >= 15 dias trabalhados)
  mediaVariaveisCentavos?: number;
}): ResultadoDecimoTerceiro {
  const avos = Math.min(12, Math.max(0, Math.round(params.mesesTrabalhados)));
  const remuneracaoBase =
    Math.max(0, params.salarioBaseCentavos) +
    Math.max(0, params.mediaVariaveisCentavos ?? 0);

  const brutoIntegral = Math.round((remuneracaoBase * avos) / 12);
  const primeiraParcela = Math.round(brutoIntegral / 2);
  const inssEstimado = estimarInssProgressivoCentavos(brutoIntegral);
  const segundaParcelaLiquida = Math.max(
    0,
    brutoIntegral - primeiraParcela - inssEstimado
  );

  return {
    avosConsiderados: avos,
    remuneracaoBaseCalculoCentavos: remuneracaoBase,
    brutoIntegralCentavos: brutoIntegral,
    primeiraParcelaCentavos: primeiraParcela,
    inssEstimadoCentavos: inssEstimado,
    segundaParcelaLiquidaCentavos: segundaParcelaLiquida,
    totalLiquidoEstimadoCentavos: primeiraParcela + segundaParcelaLiquida,
  };
}

// -----------------------------------------------------------------------------
// Cálculo de Férias + 1/3 Constitucional + Abono Pecuniário (Art. 130 CLT)
// -----------------------------------------------------------------------------
export function obterDireitoDiasFeriasClt(faltasInjustificadas: number): number {
  const f = Math.max(0, Math.round(faltasInjustificadas));
  if (f <= 5) return 30;
  if (f <= 14) return 24;
  if (f <= 23) return 18;
  if (f <= 32) return 12;
  return 0;
}

export interface ResultadoFerias {
  diasDireitoClt: number;
  diasGozoEfetivo: number;
  diasAbonoVendidos: number;
  valorFeriasGozoCentavos: number;
  tercoConstitucionalCentavos: number;
  valorAbonoPecuniarioCentavos: number;
  tercoSobreAbonoCentavos: number;
  brutoTotalCentavos: number;
  inssEstimadoCentavos: number;
  liquidoEstimadoCentavos: number;
}

export function calcularFerias(params: {
  salarioBaseCentavos: number;
  faltasInjustificadasPeriodo?: number;
  mediaVariaveisCentavos?: number;
  venderUmTercoAbono?: boolean;
}): ResultadoFerias {
  const diasDireito = obterDireitoDiasFeriasClt(
    params.faltasInjustificadasPeriodo ?? 0
  );

  if (diasDireito === 0) {
    return {
      diasDireitoClt: 0,
      diasGozoEfetivo: 0,
      diasAbonoVendidos: 0,
      valorFeriasGozoCentavos: 0,
      tercoConstitucionalCentavos: 0,
      valorAbonoPecuniarioCentavos: 0,
      tercoSobreAbonoCentavos: 0,
      brutoTotalCentavos: 0,
      inssEstimadoCentavos: 0,
      liquidoEstimadoCentavos: 0,
    };
  }

  const remuneracaoBase =
    Math.max(0, params.salarioBaseCentavos) +
    Math.max(0, params.mediaVariaveisCentavos ?? 0);

  const diasAbono = params.venderUmTercoAbono
    ? Math.floor(diasDireito / 3)
    : 0;
  const diasGozo = diasDireito - diasAbono;

  const valorDia = remuneracaoBase / 30;
  const valorFeriasGozo = Math.round(valorDia * diasGozo);
  const tercoConstitucional = Math.round(valorFeriasGozo / 3);

  const valorAbono = Math.round(valorDia * diasAbono);
  const tercoAbono = Math.round(valorAbono / 3);

  const baseInss = valorFeriasGozo + tercoConstitucional;
  const inssEstimado = estimarInssProgressivoCentavos(baseInss);
  const brutoTotal =
    valorFeriasGozo + tercoConstitucional + valorAbono + tercoAbono;

  return {
    diasDireitoClt: diasDireito,
    diasGozoEfetivo: diasGozo,
    diasAbonoVendidos: diasAbono,
    valorFeriasGozoCentavos: valorFeriasGozo,
    tercoConstitucionalCentavos: tercoConstitucional,
    valorAbonoPecuniarioCentavos: valorAbono,
    tercoSobreAbonoCentavos: tercoAbono,
    brutoTotalCentavos: brutoTotal,
    inssEstimadoCentavos: inssEstimado,
    liquidoEstimadoCentavos: Math.max(0, brutoTotal - inssEstimado),
  };
}
