const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/**
 * Converte um valor em reais (número decimal) para centavos inteiros.
 * Evita erros de ponto flutuante arredondando para o inteiro mais próximo.
 */
export function reaisParaCentavos(valorEmReais: number): number {
  if (!Number.isFinite(valorEmReais)) {
    throw new RangeError("Valor monetário inválido.");
  }
  return Math.round(valorEmReais * 100);
}

/**
 * Converte um valor inteiro em centavos para reais (número decimal).
 */
export function centavosParaReais(centavos: number): number {
  if (!Number.isFinite(centavos)) {
    throw new RangeError("Valor em centavos inválido.");
  }
  return Math.round(centavos) / 100;
}

/**
 * Formata centavos inteiros como moeda brasileira (ex.: 125050 -> "R$ 1.250,50").
 */
export function formatarMoeda(centavos: number): string {
  if (!Number.isFinite(centavos)) {
    return brlFormatter.format(0);
  }
  const reais = centavosParaReais(centavos);
  return brlFormatter.format(Object.is(reais, -0) ? 0 : reais);
}

/**
 * Interpreta uma entrada digitada pelo usuário (ex.: "1.250,50", "R$ 300,00", "-45.20")
 * e retorna o valor em centavos inteiros, ou null se não for um número válido.
 */
export function parseMoedaInput(entrada: string): number | null {
  const texto = entrada.trim();
  if (!texto) return null;

  const negativo = texto.startsWith("-") || texto.includes("(-");
  const limpo = texto.replace(/[^\d.,]/g, "");
  if (!limpo) return null;

  const ultimaVirgula = limpo.lastIndexOf(",");
  const ultimoPonto = limpo.lastIndexOf(".");
  let normalizado: string;

  if (ultimaVirgula !== -1 && ultimoPonto !== -1) {
    // O separador que aparece por último é o decimal
    if (ultimaVirgula > ultimoPonto) {
      normalizado = limpo.replace(/\./g, "").replace(",", ".");
    } else {
      normalizado = limpo.replace(/,/g, "");
    }
  } else if (ultimaVirgula !== -1) {
    const partes = limpo.split(",");
    if (partes.length > 2) {
      normalizado = partes.slice(0, -1).join("") + "." + partes.at(-1);
    } else {
      normalizado = limpo.replace(",", ".");
    }
  } else if (ultimoPonto !== -1) {
    const partes = limpo.split(".");
    const decimais = partes.at(-1) ?? "";
    // Se tiver mais de um ponto ou exatamente 3 dígitos após o único ponto (ex.: "1.000"), trata como milhar
    if (partes.length > 2 || decimais.length === 3) {
      normalizado = partes.join("");
    } else {
      normalizado = limpo;
    }
  } else {
    normalizado = limpo;
  }

  const numero = Number(normalizado);
  if (!Number.isFinite(numero)) return null;

  const centavos = reaisParaCentavos(numero);
  return negativo && centavos > 0 ? -centavos : centavos;
}
