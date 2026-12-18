# Guia Passo a Passo — Conectar Supabase e Publicar na Vercel

Este guia explica como criar o **projeto de testes no Supabase**, aplicar todas as **5 migrations SQL (Fases 1 a 5)**, configurar o `.env.local` e publicar na Vercel.

---

## Parte 1 — Criar o projeto no Supabase

> Conforme a especificação (seção 8), recomendamos manter **dois projetos separados no Supabase**: um de **testes/homologação** (`labor-consultoria-dev`) e outro de **produção** (`labor-consultoria-prod`).

1. Acesse [supabase.com](https://supabase.com) e entre na sua conta.
2. Clique em **New project**.
3. Preencha:
   - **Name:** `labor-consultoria-dev`
   - **Database Password:** crie uma senha forte e guarde em local seguro.
   - **Region:** escolha **South America (São Paulo)** (`sa-east-1`).
4. Aguarde cerca de 1 a 2 minutos até o banco terminar de provisionar.

---

## Parte 2 — Executar as 5 Migrations SQL (em ordem)

No menu lateral do Supabase, abra **SQL Editor → New query** e execute um arquivo por vez, exatamente nesta ordem:

1. **Fase 1 (Perfis, Papéis, Auditoria e RLS base):**  
   [`supabase/migrations/202612080001_fase1_fundacao.sql`](../supabase/migrations/202612080001_fase1_fundacao.sql)
2. **Fase 2 (Tipos de Consultoria, Empresas e Contratos):**  
   [`supabase/migrations/202612100001_fase2_empresas_contratos.sql`](../supabase/migrations/202612100001_fase2_empresas_contratos.sql)
3. **Fase 3 (Categorias DRE, Contas Bancárias, Lançamentos, Notinhas e View `vw_dre_mensal`):**  
   [`supabase/migrations/202612160001_fase3_financeiro_dre.sql`](../supabase/migrations/202612160001_fase3_financeiro_dre.sql)
4. **Fase 4 (Recibos Numerados e Relatórios Finais):**  
   [`supabase/migrations/202612160002_fase4_documentos.sql`](../supabase/migrations/202612160002_fase4_documentos.sql)
5. **Fase 5 (Colaboradores e Registros de Ponto):**  
   [`supabase/migrations/202612160003_fase5_rh.sql`](../supabase/migrations/202612160003_fase5_rh.sql)

Ao final, confirme em **Table Editor** que todas as 12 tabelas e a view `vw_dre_mensal` aparecem no schema `public`.

---

## Parte 3 — Desativar Cadastro Público no Supabase Auth

1. Vá em **Authentication → Sign In / Providers** (ou **Settings**).
2. Desative **Allow new users to sign up** (novos usuários entram apenas por convite do administrador).
3. Em **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:**
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/definir-senha`

---

## Parte 4 — Configurar o `.env.local`

1. Em **Project Settings → API**, copie `Project URL`, `anon key` e (opcionalmente, para convites direto pela tela) `service_role key`.
2. Atualize o arquivo `.env.local` na raiz do projeto:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://seu-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon
   SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role-opcional
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   NEXT_PUBLIC_DEV_PREVIEW=false
   ```

---

## Parte 5 — Criar o Primeiro Administrador (Sr. Hilton)

1. Em **Authentication → Users**, clique em **Add user → Create new user** e cadastre o e-mail e senha inicial do administrador.
2. No **SQL Editor**, promova o perfil para `admin`:
   ```sql
   update public.perfis
   set papel = 'admin',
       nome = 'Hilton José de Oliveira'
   where lower(email) = lower('email-do-administrador@dominio.com');
   ```
3. Reinicie `npm run dev`, entre em `http://localhost:3000` e ative o **2FA** em **Configurações → Meu Perfil & 2FA**.

---

## Parte 6 — Publicar na Vercel

1. Suba o código para um repositório **privado** no GitHub (o `.env.local` já está protegido no `.gitignore`).
2. Importe o projeto em [vercel.com](https://vercel.com) e cadastre as variáveis `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (opcional) e `NEXT_PUBLIC_APP_URL`.
3. Adicione `https://sua-url.vercel.app/auth/callback` e `https://sua-url.vercel.app/definir-senha` nas **Redirect URLs** do Supabase Auth.
