import { z } from "zod";

export const configuracaoFinanceiraSchema = z.object({
  depreciacaoPercentual: z.number().min(0).max(100),
  cartaoPercentual: z.number().min(0).max(100),
  mostrarNotinhas: z.boolean(),
  regime: z.enum(["competencia", "caixa"]),
  mostrarHonorarios: z.boolean(),
});

export type ConfiguracaoFinanceira = z.infer<typeof configuracaoFinanceiraSchema>;

export const CONFIGURACAO_FINANCEIRA_PADRAO: ConfiguracaoFinanceira = {
  depreciacaoPercentual: 0,
  cartaoPercentual: 0,
  mostrarNotinhas: true,
  regime: "competencia",
  mostrarHonorarios: false,
};

export function lerConfiguracaoFinanceira(valor: unknown): ConfiguracaoFinanceira {
  const resultado = configuracaoFinanceiraSchema.safeParse(valor);
  return resultado.success ? resultado.data : { ...CONFIGURACAO_FINANCEIRA_PADRAO };
}
