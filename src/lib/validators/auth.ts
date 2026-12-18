import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Informe seu e-mail.")
    .email("Informe um e-mail válido."),
  password: z
    .string()
    .min(6, "A senha deve ter pelo menos 6 caracteres."),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const totpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Digite o código de 6 dígitos do aplicativo autenticador."),
});

export type TotpInput = z.infer<typeof totpSchema>;

export const recuperarSenhaSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Informe seu e-mail.")
    .email("Informe um e-mail válido."),
});

export type RecuperarSenhaInput = z.infer<typeof recuperarSenhaSchema>;

export const definirSenhaSchema = z
  .object({
    password: z
      .string()
      .min(8, "A nova senha deve ter pelo menos 8 caracteres.")
      .max(128, "A senha é muito longa."),
    confirmPassword: z.string().min(1, "Confirme a nova senha."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export type DefinirSenhaInput = z.infer<typeof definirSenhaSchema>;

export const atualizarPerfilSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, "O nome deve ter pelo menos 2 caracteres.")
    .max(120, "O nome pode ter no máximo 120 caracteres."),
});

export type AtualizarPerfilInput = z.infer<typeof atualizarPerfilSchema>;

export const convidarUsuarioSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, "Informe o nome completo (mínimo 2 caracteres).")
    .max(120, "O nome pode ter no máximo 120 caracteres."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Informe um e-mail válido."),
  papel: z.enum(["admin", "assistente", "leitura"], {
    message: "Selecione um perfil de acesso válido.",
  }),
});

export type ConvidarUsuarioInput = z.infer<typeof convidarUsuarioSchema>;
