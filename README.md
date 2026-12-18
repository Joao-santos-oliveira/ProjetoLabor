# Labor Consultoria e Recrutação — Sistema Interno (Projeto 2027)

Sistema web interno da **Labor Consultoria** para reunir empresas atendidas, contratos, financeiro (lançamentos, planilha RXD, DRE, recibos e relatórios) e RH (colaboradores, ponto, 13º e férias) em um único painel com histórico permanente e auditoria.

---

## Documentação e Rotina de Acompanhamento

- **[Acompanhamento do Projeto](docs/ACOMPANHAMENTO.md):** status de cada fase e rotina de trabalho/validação.
- **[Registro de Decisões](docs/DECISOES.md):** decisões já tomadas (`DEC-xxx`) e pendências abertas (`PEND-xxx`).
- **[Diário de Construção](docs/DIARIO_DE_CONSTRUCAO.md):** lista técnica de como cada parte foi construída.
- **[Guia Supabase e Vercel](docs/GUIA_SUPABASE.md):** passo a passo para criar o banco de testes, usuário administrador e publicar.

---

## Stack Tecnológica

- **Framework:** Next.js (App Router) + React + TypeScript (`strict`)
- **Estilo e UI:** Tailwind CSS v4 + componentes estilo shadcn/ui (Radix UI) + `lucide-react` + `motion`
- **Busca rápida e notificações:** `cmdk` (`Ctrl+K`) + `sonner`
- **Formulários e validação:** React Hook Form + Zod
- **Banco e Autenticação:** Supabase (PostgreSQL + Row Level Security + Auth + MFA/2FA)
- **Qualidade e Testes:** ESLint, Prettier, TypeScript (`tsc --noEmit`) e Vitest

---

## Comandos Úteis

```bash
# Instalar dependências
npm install

# Rodar servidor local de desenvolvimento
npm run dev

# Verificar tipagem, lint, testes e build
npm run typecheck
npm run lint
npm run test
npm run build
```

Para configurar o banco e ativar o login, siga o [Guia Supabase](docs/GUIA_SUPABASE.md).
