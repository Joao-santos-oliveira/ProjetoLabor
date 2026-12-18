/**
 * Remove qualquer caractere não numérico de CPF ou CNPJ.
 */
export function limparDocumento(documento: string): string {
  return documento.replace(/\D/g, "");
}

function todosDigitosIguais(digitos: string): boolean {
  return /^(\d)\1+$/.test(digitos);
}

/**
 * Valida CPF verificando tamanho (11 dígitos), repetição e dígitos verificadores.
 */
export function validarCPF(cpf: string): boolean {
  const digitos = limparDocumento(cpf);
  if (digitos.length !== 11 || todosDigitosIguais(digitos)) {
    return false;
  }

  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += Number(digitos[i]) * (10 - i);
  }
  let resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(digitos[9])) return false;

  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += Number(digitos[i]) * (11 - i);
  }
  resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;

  return resto === Number(digitos[10]);
}

/**
 * Valida CNPJ verificando tamanho (14 dígitos), repetição e dígitos verificadores.
 */
export function validarCNPJ(cnpj: string): boolean {
  const digitos = limparDocumento(cnpj);
  if (digitos.length !== 14 || todosDigitosIguais(digitos)) {
    return false;
  }

  const calcularDigito = (base: string, pesos: number[]) => {
    let soma = 0;
    for (let i = 0; i < pesos.length; i++) {
      soma += Number(base[i]) * pesos[i];
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const d1 = calcularDigito(digitos.slice(0, 12), pesos1);
  if (d1 !== Number(digitos[12])) return false;

  const d2 = calcularDigito(digitos.slice(0, 13), pesos2);
  return d2 === Number(digitos[13]);
}

/**
 * Valida CPF (11 dígitos) ou CNPJ (14 dígitos).
 */
export function validarDocumento(documento: string): boolean {
  const digitos = limparDocumento(documento);
  if (digitos.length === 11) return validarCPF(digitos);
  if (digitos.length === 14) return validarCNPJ(digitos);
  return false;
}

export function formatarCPF(cpf: string): string {
  const d = limparDocumento(cpf);
  if (d.length !== 11) return cpf;
  return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

export function formatarCNPJ(cnpj: string): string {
  const d = limparDocumento(cnpj);
  if (d.length !== 14) return cnpj;
  return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
}

export function formatarDocumento(documento: string): string {
  const d = limparDocumento(documento);
  if (d === DOCUMENTO_A_INFORMAR) return "A informar";
  if (d.length === 11) return formatarCPF(d);
  if (d.length === 14) return formatarCNPJ(d);
  return documento;
}

// Valor reservado para cadastros cujo documento ainda será informado.
export const DOCUMENTO_A_INFORMAR = "00000000000";
