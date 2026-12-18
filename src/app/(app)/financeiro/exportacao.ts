"use server";

import { criarArquivoFinanceiro } from "@/lib/exportar-planilha-financeira";
import type { LancamentoComRelacoes } from "@/types/database";
import type { DreLinha, RegimeDre } from "@/lib/financeiro";

export async function gerarExcelFinanceiro(dados: {
  empresa: string;
  competencia: string;
  lancamentos: LancamentoComRelacoes[];
  dre?: DreLinha[];
  regime?: RegimeDre;
}): Promise<string> {
  const arquivo = await criarArquivoFinanceiro(dados);
  return Buffer.from(arquivo).toString("base64");
}
