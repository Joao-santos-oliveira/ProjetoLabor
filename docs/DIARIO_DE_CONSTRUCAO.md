# Diário de Construção — Como Cada Parte Foi Feita

## 18/12/2026 — Meses, Excel e gráficos

- A opção Novo mês abre um período vazio por empresa e preserva os lançamentos anteriores.
- A exportação XLSX inclui cabeçalhos, formatação monetária, filtros, totais e fórmulas.
- Os gráficos oferecem barras e linhas mensais, distribuição em pizza e ranking por categoria ou forma de pagamento.
- A migração `202612180002_competencias_financeiras.sql` registra meses abertos sem lançamentos.

## 18/12/2026 — Rotina financeira

- Corrigidas as alturas das barras e a apuração de entradas e saídas nos gráficos.
- Adicionados ajustes por empresa, estimativas opcionais na DRE e painel de honorários.
- A seleção de período atualiza a data da linha rápida. O lançamento aguarda a gravação para evitar envios repetidos.
- A migração de configuração financeira deve ser aplicada ao banco para persistir as preferências.

Este documento registra, em linguagem direta e organizada por módulo, **o que foi construído**, **como funciona por dentro**, **onde cada arquivo está** e **como testar**.

---

## Fase 1 — Fundação (08/12/2026)

### 1. Estrutura Base do Projeto (Next.js + TypeScript + Tailwind v4)
- **O que foi feito:** Inicialização do projeto com Next.js App Router, TypeScript estrito (`strict: true`), Tailwind CSS v4, ESLint, Prettier e Vitest para testes unitários.
- **Cabeçalhos de segurança:** Configurados em `next.config.ts` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`).
- **Arquivos principais:**
  - `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `.env.example`, `.gitignore`.

### 2. Identidade Visual Suavizada e Logotipo
- **O que foi feito:**
  - Preservamos a imagem enviada em `public/brand/logo-original.png`.
  - Criamos uma paleta sóbria e menos saturada em `src/app/globals.css`, com variantes para **tema claro** e **tema escuro** (verde-pinho suave + dourado champagne/sóbrio + neutros quentes/grafite).
  - Criamos o componente vetorial `LaborLogo` em `src/components/brand/labor-logo.tsx` com três modos: `full` (completo com coroa, nome e base), `horizontal` (para cabeçalhos/menu aberto) e `mark` (somente a coroa quando a barra lateral está recolhida).
  - Adicionamos o favicon oficial em `src/app/icon.svg`.

### 3. Banco de Dados, Perfis e Auditoria (SQL + RLS)
- **O que foi feito:** Criamos a migration `supabase/migrations/202612080001_fase1_fundacao.sql` contendo:
  - Tipo `papel_usuario` (`admin`, `assistente`, `leitura`).
  - Tabela `perfis` ligada 1:1 com `auth.users`, incluindo `criado_em`, `atualizado_em`, `arquivado_em` e `ativo`.
  - Tabela `audit_log` para gravar `INSERT`, `UPDATE`, `ARCHIVE`, `RESTORE`, `DELETE`, `LOGIN` e `VIEW_SENSITIVE` com os dados `antes` e `depois` em JSON.
  - Triggers automáticos:
    - `trg_perfis_atualizado_em`: atualiza `atualizado_em` automaticamente.
    - `trg_perfis_proteger_campos`: impede no próprio banco que um usuário comum altere seu próprio `papel`, `ativo`, `arquivado_em` ou `email`.
    - `trg_perfis_auditoria`: grava automaticamente qualquer mudança em `audit_log`.
    - `on_auth_user_created`: cria o perfil automaticamente quando um usuário é convidado no Supabase Auth.
  - **Row Level Security (RLS):** ativada e forçada em `perfis` e `audit_log`. Somente administradores veem todos os usuários e consultam a tabela de auditoria.

### 4. Regras de Domínio e Validadores (Reutilizáveis para as Fases 2 a 5)
- **Dinheiro em centavos (`src/lib/money.ts`):** `reaisParaCentavos`, `centavosParaReais`, `formatarMoeda` (`R$ 1.250,50`) e `parseMoedaInput`.
- **Documentos CPF/CNPJ (`src/lib/documents.ts`):** validação matemática real dos dígitos verificadores (`validarCPF`, `validarCNPJ`, `validarDocumento`) e formatação (`formatarCPF`, `formatarCNPJ`, `formatarDocumento`).
- **Permissões (`src/lib/permissions.ts`):** funções centrais de verificação de acesso para `admin`, `assistente` e `leitura`.
- **Schemas Zod (`src/lib/validators/auth.ts`):** validação de login, código TOTP de 6 dígitos, recuperação de senha, definição de senha, edição de nome e convite de usuário.

### 5. Autenticação, Proteção de Rotas e 2FA
- **O que foi feito:**
  - Clientes Supabase separados para navegador (`src/lib/supabase/client.ts`), servidor/SSR (`src/lib/supabase/server.ts`), proxy/middleware (`src/lib/supabase/middleware.ts`) e ações administrativas (`src/lib/supabase/admin.ts`).
  - Proteção global de rotas: nenhuma página interna abre sem login quando em produção ou com Supabase configurado.
  - Tela de login (`src/app/(auth)/login/page.tsx` + `src/components/auth/login-form.tsx`) com suporte a **2FA (TOTP)**, **recuperação de senha** e aviso de que o **cadastro público é desativado**.
  - Fluxo PKCE de callback (`src/app/auth/callback/route.ts`) e definição de senha para convidados (`src/app/(auth)/definir-senha/page.tsx`).

### 6. Interface Executiva, Navegação e Configurações
- **Layout principal (`src/components/layout/`):**
  - Barra lateral recolhível no computador (salva preferência no navegador) e gaveta deslizante no celular.
  - Cabeçalho com busca rápida, alternador de tema claro/escuro e menu do usuário.
  - **Paleta de comandos (`Ctrl+K`)** via `cmdk` para navegar para qualquer tela ou trocar o tema instantaneamente.
  - Esqueleto de carregamento (`src/app/(app)/loading.tsx`) para evitar telas em branco.
  - Páginas de roteiro para `/empresas`, `/contratos`, `/financeiro`, `/documentos` e `/rh` mostrando o escopo planejado de cada fase.
- **Tela de Configurações (`src/app/(app)/configuracoes/`):**
  - **Meu Perfil & 2FA:** alteração do próprio nome e fluxo completo de ativação/remoção de autenticador TOTP (QR Code + código manual + confirmação de 6 dígitos).
  - **Usuários e Perfis (Admin):** tabela (vira cartões no celular), convite de novos usuários, troca de papel (com trava para não remover o último admin) e **Arquivar/Restaurar com botão Desfazer no toast**.
  - **Auditoria (Admin):** listagem dos últimos 50 eventos com visualização expansível do JSON `antes` e `depois`.
  - **Aparência:** seleção entre Claro, Escuro e Automático + amostra da paleta Labor.

### 7. Testes Automatizados Criados
- `src/lib/__tests__/money.test.ts`
- `src/lib/__tests__/documents.test.ts`
- `src/lib/__tests__/permissions.test.ts`
- `src/lib/__tests__/auth-validators.test.ts`

### 8. Atualização de Diretriz (09/12/2026)
- Registrada a decisão **`DEC-008`** em `docs/DECISOES.md`: as futuras telas de planilhas (Fase 3 — Financeiro/RXD/DRE) serão projetadas para **substituir o Excel no uso diário** com apresentação visual limpa e prática para mostrar diretamente aos clientes.
- Atualizado o roteiro exibido na tela `/financeiro` (`src/app/(app)/financeiro/page.tsx`) para refletir essa prioridade.

### 9. Redesign com Movimento, Proporção e Camadas em 3 Planos (09/12/2026)
- Após inspeção real no Chrome de **Wozber**, **Toggl** e **SquadEasy** comparada ao `localhost:3000`, atualizamos a **`DEC-009`** e reescrevemos a apresentação visual:
  - **Manipulação de proporção:** títulos display em `42px–66px` (`line-height: 0.96`, `tracking: -0.035em`) em dois tons direto sobre o canvas aberto, sem caixas prendendo o topo.
  - **Ilhas flutuantes de navegação:** sidebar destacada das bordas com pílula ativa deslizante (`layoutId`) e topo dividido em ilhas flutuantes + pílula viva de status no canto inferior direito (estilo Toggl).
  - **Composições vivas em 3 planos sobrepostos (`src/components/home/hero-visual-stage.tsx` e `src/components/auth/login-showcase.tsx`):** dial radial em rotação contínua, folha executiva DRE inclinada com gráfico animado, sticker dourado inclinado rompendo a borda (estilo SquadEasy) e parallax suave de mouse e scroll.
  - **Métricas tipográficas abertas (`src/components/home/animated-metrics-strip.tsx`):** números grandes `48px–56px` sem caixas nem quadradinhos de ícone, com linhas horizontais animadas ao rolar.
  - **Palco interativo escuro (`src/components/home/modules-interactive-stage.tsx`):** substitui a grade repetitiva de 5 cards por um palco único de alto contraste com abas deslizantes, ciclo automático suave e artefato visual animado exclusivo para cada módulo.

---

## Fase 2 — Empresas e Contratos (10/12/2026)

### 1. Banco de Dados e RLS (`supabase/migrations/202612100001_fase2_empresas_contratos.sql`)
- Tabelas `tipos_consultoria` (com 4 tipos iniciais), `empresas` (`ativa`/`encerrada`, `documento` 11 ou 14 dígitos) e `contratos` (`valor_centavos` inteiro, datas válidas, status `ativo`/`encerrado`/`renovado`, `arquivo_url`).
- Triggers automáticos de `atualizado_em` e `audit_log` + Row Level Security forçada em todas as tabelas (`admin`/`assistente` editam, `leitura` apenas consulta, `admin` exclusão definitiva).

### 2. Regras, Validadores e Camada de Dados
- `src/lib/validators/empresas.ts`: validação Zod de empresas (com CPF/CNPJ real) e contratos (impede data final menor que inicial e valida moeda BRL).
- `src/lib/contracts.ts`: cálculo de dias para vencimento, alerta preventivo (<= 15d crítico, <= 30d atenção), progresso de vigência e exportação CSV em português (BOM UTF-8).
- `src/lib/data/empresas.ts` + `src/lib/data/empresas-mock.ts` + `src/app/(app)/empresas/actions.ts`: leitura/gravação no Supabase com fallback interativo para prévia local.

### 3. Telas Entregues
- **`/empresas`:** busca instantânea, filtros por status e tipo de consultoria, ordenação, exportação CSV, modal de cadastro/edição, arquivamento com botão *Desfazer* e cartões responsivos no celular.
- **`/empresas/[id]` (Ficha da Empresa):** abas *Resumo*, *Contratos* (com cadastro direto e barra de vigência), *Financeiro*, *RH*, *Documentos* e *Histórico (linha do tempo)*.
- **`/contratos`:** faixa de métricas abertas, filtros em pílula (*Em radar*, *Ativos*, *Renovados/Encerrados*), barras de progresso, alertas de vencimento e modal de novo contrato.
- **`/` (Visão Geral):** KPIs de *Empresas ativas*, *Contratos em radar* e *Carteira contratual* conectados aos dados da Fase 2.


---

## Fase 3 — Financeiro, Planilhas Nativas, ENT x SAI e DRE (16/12/2026)

### 1. Análise das Duas Planilhas Reais e Banco de Dados (`supabase/migrations/202612160001_fase3_financeiro_dre.sql`)
- A partir dos dois arquivos Excel enviados (`FLUXO_DE_CAIXA_E_DRE_-_DEZEMBRO`), mapeamos exatamente a operação real da consultoria e criamos:
  - `categorias`: plano padrão de 19 categorias ligadas aos 9 grupos oficiais da DRE.
  - `contas_bancarias`: contas por empresa com banco, número, responsável (ex.: César, Júnior) e `saldo_inicial_centavos`.
  - `lancamentos`: unifica as abas `RECEITAS` e `DESPESAS` com `favorecido`, `forma_pagamento` (PIX, Dinheiro, Cartão, Boleto, Cheque, Depósito, Notinha), `status` (`pago`/`pendente`), `data_lancamento` (caixa) e `competencia` (`YYYY-MM`).
  - `notinhas`: controla vendas `a_prazo` e `pagamento` para clientes de comércio/varejo.
  - `vw_dre_mensal`: view SQL com `security_invoker = true` agregando automaticamente por empresa, competência, mês-caixa e grupo DRE.
  - Triggers de auditoria + RLS forçada em todas as tabelas.

### 2. Motor de Cálculo e Importação do Excel (`src/lib/financeiro.ts`)
- **`calcularDre`**: gera as **15 linhas completas** da DRE executiva (`ROB` com desdobramento por forma de pagamento, `Impostos`, `Deduções`, `ROL`, `Custos CMV/CPV`, `Margem de Contribuição`, `Despesas Operacionais` por categoria, `EBITDA`, `Depreciação`, `EBIT`, `Receitas/Despesas Financeiras`, `LAIR`, `IRPJ/CSLL` e `Lucro Líquido` + coluna `AV %`), permitindo alternar em 1 clique entre **Regime de Competência** e **Regime de Caixa**.
- **`calcularEntradasSaidas`**: reconstrói a aba `ENT X SAI` (*Relatório Final de Entradas*, *Relatório Final de Saídas por Categoria*, quadro *Finalizando o Período — Sobras* e conciliação de *Contas Bancárias* e *Notinhas*).
- **`parseImportacaoPlanilha`**: permite **copiar células direto do Excel (`Ctrl+C` / `Ctrl+V`)** ou enviar arquivo `.csv`/`.tsv`, detectando cabeçalhos automaticamente, ignorando linhas de `TOTAL` e exibindo prévia validada antes de gravar.

### 3. Interface Visual (`/financeiro` — `src/components/financeiro/financeiro-client.tsx`)
- Botão **Modo Cliente** que oculta controles de edição para reuniões de apresentação.
- Edição direta na linha (duplo clique ou ícone de lápis) com recálculo instantâneo da DRE e arquivamento com *Desfazer*.
- 5 abas integradas: *Planilha Receitas & Despesas*, *Entradas x Saídas & Contas*, *DRE Completa (15 linhas)*, *Notinhas (A Prazo)* e *Evolução & Gráficos*.

---

## Fase 4 — Documentos: Recibos e Relatório Final Executivo (16/12/2026)

### 1. Banco de Dados (`supabase/migrations/202612160002_fase4_documentos.sql`)
- Tabelas `recibos` (numeração sequencial por empresa, valor em centavos, favorecido, forma de pagamento, vínculo opcional com colaborador) e `relatorios`, ambas com auditoria automática e RLS forçada.

### 2. Folha A4 de Pré-visualização e Exportação (`/documentos` — `src/components/documentos/documentos-client.tsx`)
- **Emissor de Recibos Numerados:** formulário lateral sincronizado em tempo real com uma folha A4 na tela trazendo o logotipo da Labor, número sequencial, dados da empresa pagadora e linha de assinatura.
- **Relatório Final Executivo:** consolida em uma página A4 limpa o cabeçalho da empresa cliente, *Entradas / Saídas / Sobras do Período*, *Composição das Saídas*, *Saldos das Contas Bancárias* e *Síntese da DRE*.
- Folha de estilo `@media print` em `src/app/globals.css` para impressão/salvamento nativo em PDF sem menus laterais, além de exportação mensal `.csv` UTF-8 para Excel.

---

## Fase 5 — RH: Colaboradores, Ponto, 13º e Férias (16/12/2026)

### 1. Banco de Dados (`supabase/migrations/202612160003_fase5_rh.sql`)
- Tabelas `colaboradores` (`salario_base_centavos`, cargo, admissão/demissão, status) e `registros_ponto` (entrada, início/fim de intervalo, saída, falta justificada/injustificada) + chave estrangeira em `recibos.colaborador_id`.

### 2. Motor Trabalhista CLT (`src/lib/rh.ts`) e Tela (`/rh` — `src/components/rh/rh-client.tsx`)
- Cálculo de horas líquidas trabalhadas por dia descontando intervalo de almoço.
- Simulador com memória de cálculo passo a passo de **13º Salário** (avos `1/12`, 1ª parcela 50%, INSS progressivo estimado e 2ª parcela líquida) e **Férias** (escala de dias do Art. 130 da CLT conforme faltas injustificadas, `1/3` constitucional e opção de venda de `1/3` em abono pecuniário), acompanhado de aviso de conferência contábil.
- Integração direta com `/documentos` para emitir recibo salarial do colaborador em 1 clique e integração completa na **Ficha da Empresa (`/empresas/[id]`)**, **Visão Geral (`/`)** e **Paleta `Ctrl+K`**.
