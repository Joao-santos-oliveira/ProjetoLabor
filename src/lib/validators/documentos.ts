import { z } from "zod";
import { parseMoedaInput } from "@/lib/money";

export const reciboSchema = z.object({
  empresa_id: z.string().min(1, "Selecione a empresa."),
  colaborador_id: z.string().nullable().optional(),
  pagador_recebedor: z
    .string()
    .trim()
    .min(2, "Informe o nome do favorecido/recebedor."),
  referente_a: z
    .string()
    .trim()
    .min(3, "Descreva a que se refere este recibo."),
  valor: z
    .string()
    .trim()
    .min(1, "Informe o valor.")
    .refine((val) => {
      const centavos = parseMoedaInput(val);
      return centavos !== null && centavos > 0;
    }, "Informe um valor maior que zero."),
  data_emissao: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida."),
  forma_pagamento: z.string().trim().min(2, "Informe a forma de pagamento."),
  observacao: z.string().trim().max(300).optional(),
});

export type ReciboFormInput = z.infer<typeof reciboSchema>;
