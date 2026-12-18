"use server";

import { criarArquivoFinanceiro } from "@/lib/exportar-planilha-financeira";
import type { LancamentoComRelacoes } from "@/types/database";
import type { DreLinha } from "@/lib/financeiro";

export async function gerarExcelFinanceiro(dados: {
  empresa: string;
  competencia: string;
  lancamentos: LancamentoComRelacoes[];
  dre?: DreLinha[];
}): Promise<string> {
  const arquivo = await criarArquivoFinanceiro(dados);
  return Buffer.from(arquivo).toString("base64");
}
