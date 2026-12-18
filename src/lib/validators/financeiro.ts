import { z } from "zod";
import { parseMoedaInput } from "@/lib/money";

export const lancamentoSchema = z.object({
  empresa_id: z.string().min(1, "Selecione a empresa."),
  categoria_id: z.string().min(1, "Selecione a categoria."),
  contrato_id: z.string().nullable().optional(),
  conta_bancaria_id: z.string().nullable().optional(),
  tipo: z.enum(["receita", "despesa"]),
  data_lancamento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida."),
  competencia: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Informe a competência (AAAA-MM)."),
  descricao: z
    .string()
    .trim()
    .min(2, "Informe a descrição do lançamento.")
    .max(180, "Descrição muito longa."),
  favorecido: z.string().trim().max(140).optional(),
  valor: z
    .string()
    .trim()
    .min(1, "Informe o valor.")
    .refine((val) => {
      const centavos = parseMoedaInput(val);
      return centavos !== null && centavos > 0;
    }, "Informe um valor maior que zero."),
  forma_pagamento: z.enum([
    "pix",
    "dinheiro",
    "cartao_credito",
    "cartao_debito",
    "boleto",
    "cheque",
    "deposito",
    "notinha",
    "outro",
  ]),
  status: z.enum(["pago", "pendente"]),
  parcela: z.string().trim().max(40).optional(),
  observacao: z.string().trim().max(300).optional(),
});

export type LancamentoFormInput = z.infer<typeof lancamentoSchema>;

export const contaBancariaSchema = z.object({
  empresa_id: z.string().min(1, "Selecione a empresa."),
  nome: z.string().trim().min(2, "Informe o nome da conta."),
  banco: z.string().trim().min(2, "Informe o banco."),
  numero_conta: z.string().trim().max(40).optional(),
  responsavel: z.string().trim().max(80).optional(),
  saldo_inicial: z
    .string()
    .trim()
    .refine(
      (val) => !val || parseMoedaInput(val) !== null,
      "Saldo inicial inválido."
    ),
});

export type ContaBancariaFormInput = z.infer<typeof contaBancariaSchema>;

export const notinhaSchema = z.object({
  empresa_id: z.string().min(1, "Selecione a empresa."),
  data_lancamento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida."),
  competencia: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Informe a competência."),
  cliente_descricao: z
    .string()
    .trim()
    .min(2, "Informe o cliente ou descrição da notinha."),
  tipo: z.enum(["a_prazo", "pagamento"]),
  valor: z
    .string()
    .trim()
    .min(1, "Informe o valor.")
    .refine((val) => {
      const centavos = parseMoedaInput(val);
      return centavos !== null && centavos > 0;
    }, "Informe um valor válido."),
  observacao: z.string().trim().max(240).optional(),
});

export type NotinhaFormInput = z.infer<typeof notinhaSchema>;
