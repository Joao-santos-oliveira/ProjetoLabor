import { z } from "zod";
import { DOCUMENTO_A_INFORMAR, limparDocumento, validarDocumento } from "@/lib/documents";
import { parseMoedaInput } from "@/lib/money";

export const empresaSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, "Informe o nome da empresa (mínimo 2 caracteres).")
    .max(160, "Nome muito longo."),
  proprietario: z
    .string()
    .trim()
    .min(2, "Informe o nome do proprietário ou responsável.")
    .max(120, "Nome do proprietário muito longo."),
  documento: z
    .string()
    .trim()
    .refine((val) => val === "" || val === DOCUMENTO_A_INFORMAR || validarDocumento(val), {
      message: "Informe um CPF ou CNPJ válido.",
    })
    .transform((val) => val === "" ? DOCUMENTO_A_INFORMAR : limparDocumento(val)),
  endereco: z
    .string()
    .trim()
    .max(240, "Endereço muito longo.")
    .default(""),
  tipo_consultoria_id: z.string().nullable().optional(),
  status: z.enum(["ativa", "encerrada"]).default("ativa"),
});

export type EmpresaFormInput = z.input<typeof empresaSchema>;
export type EmpresaValidated = z.output<typeof empresaSchema>;

export const contratoSchema = z
  .object({
    empresa_id: z.string().min(1, "Selecione a empresa."),
    tipo_consultoria_id: z.string().nullable().optional(),
    data_inicio: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data de início válida."),
    data_fim: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data final válida."),
    valor: z
      .string()
      .trim()
      .min(1, "Informe o valor do contrato.")
      .refine(
        (val) => {
          const centavos = parseMoedaInput(val);
          return centavos !== null && centavos >= 0;
        },
        { message: "Informe um valor monetário válido (ex.: 3.500,00)." }
      ),
    status: z.enum(["ativo", "encerrado", "renovado"]).default("ativo"),
    observacao: z.string().trim().max(500, "Observação muito longa.").optional(),
    obrigacoes: z.string().trim().max(3000, "Obrigações muito longas.").optional(),
  })
  .refine((data) => data.data_fim >= data.data_inicio, {
    message: "A data final deve ser igual ou posterior à data de início.",
    path: ["data_fim"],
  });

export type ContratoFormInput = z.input<typeof contratoSchema>;
export type ContratoValidated = z.output<typeof contratoSchema>;

