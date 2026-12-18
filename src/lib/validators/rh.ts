import { z } from "zod";
import { parseMoedaInput } from "@/lib/money";

export const colaboradorSchema = z.object({
  empresa_id: z.string().min(1, "Selecione a empresa."),
  nome: z
    .string()
    .trim()
    .min(2, "Informe o nome completo do colaborador.")
    .max(140),
  cargo: z.string().trim().min(2, "Informe o cargo ou função.").max(100),
  documento: z.string().trim().max(20).optional(),
  salario_base: z
    .string()
    .trim()
    .min(1, "Informe o salário base.")
    .refine((val) => {
      const centavos = parseMoedaInput(val);
      return centavos !== null && centavos > 0;
    }, "Salário base inválido."),
  data_admissao: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data de admissão."),
  status: z.enum(["ativo", "afastado", "desligado"]),
});

export type ColaboradorFormInput = z.infer<typeof colaboradorSchema>;

export const registroPontoSchema = z.object({
  colaborador_id: z.string().min(1, "Selecione o colaborador."),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida."),
  entrada: z.string().optional(),
  intervalo_inicio: z.string().optional(),
  intervalo_fim: z.string().optional(),
  saida: z.string().optional(),
  faltou: z.boolean(),
  justificada: z.boolean(),
  observacao: z.string().trim().max(240).optional(),
});

export type RegistroPontoFormInput = z.infer<typeof registroPontoSchema>;
