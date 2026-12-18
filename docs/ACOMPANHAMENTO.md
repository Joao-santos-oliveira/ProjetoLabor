# Acompanhamento do Projeto — Labor Consultoria (Projeto 2027)

Este arquivo funciona como o **painel central de acompanhamento** entre você, seu pai (Hilton José de Oliveira — Administrador) e o agente de IA.  
Sempre que concluirmos uma etapa ou fase, este documento e o [Registro de Decisões](./DECISOES.md) + [Diário de Construção](./DIARIO_DE_CONSTRUCAO.md) são atualizados.

---

## Painel de Progresso das Fases

| Fase | Escopo Principal | Status | Validação com seu pai |
| --- | --- | --- | --- |
| **Fase 1 — Fundação** | Projeto Next.js, identidade visual, login, 2FA, perfis, RLS, auditoria, layout claro/escuro e guias de Supabase/Vercel | **Concluída (código pronto)** | Pendente conectar Supabase e ativar 2FA |
| **Fase 2 — Empresas e Contratos** | Cadastro completo, CNPJ/CPF, ficha da empresa, alertas de vencimento, linha do tempo | **Concluída (código pronto)** | Pendente validar no PC e celular |
| **Fase 3 — Financeiro & DRE** | Planilha nativa editável na linha (`RECEITAS` + `DESPESAS`), aba `ENT X SAI` com Contas Bancárias, `NOTINHAS`, DRE de 15 linhas, gráficos e importação do Excel | **Concluída (código pronto)** | Validar ajustes finos de negócio (`PEND-009` a `PEND-012`) |
| **Fase 4 — Documentos** | Emissão de Recibos numerados com prévia A4, Relatório Final Executivo A4 (PDF/impressão) e exportação mensal compatível com Excel | **Concluída (código pronto)** | Validar layout impresso do Recibo e Relatório Final |
| **Fase 5 — RH** | Colaboradores por empresa, folha de ponto com cálculo de horas/faltas e simulador trabalhista de 13º e Férias (+ 1/3 e abono) | **Concluída (código pronto)** | Conferir regras finas com contador (`PEND-003`) |

---

## Rotina de Acompanhamento

### 1. O que já está 100% operacional em `http://localhost:3000`
- **Visão Geral (`/`)**: indicadores vivos de Empresas Ativas, Contratos em Radar (`<= 30 dias`), Carteira Contratual e Resultado Líquido da DRE.
- **Empresas (`/empresas` e `/empresas/[id]`)**: busca instantânea, validação real de CPF/CNPJ, arquivamento com *Desfazer* e ficha integrada com Contratos, Financeiro, RH, Documentos e Auditoria.
- **Contratos (`/contratos`)**: radar preventivo de vencimento, barra visual de vigência e histórico de renovações.
- **Financeiro (`/financeiro`)**: construído diretamente a partir dos **dois modelos reais de planilhas** enviados — inclui **Modo Cliente** (oculta botões de edição para reuniões), edição na linha com duplo clique, **Entradas x Saídas & Saldos Bancários**, **DRE Completa de 15 linhas** (*Competência* ou *Caixa*), **Notinhas (vendas a prazo)**, **Importação copiando células direto do Excel (`Ctrl+C` / `Ctrl+V`) ou CSV** e gráficos interativos.
- **Documentos (`/documentos`)**: emissão de **Recibos numerados** com pré-visualização A4 ao vivo + **Relatório Final Executivo do Período** pronto para salvar em PDF (`Ctrl+P` / botão *Salvar PDF A4*) ou exportar para Excel (`.csv` UTF-8).
- **RH (`/rh`)**: cadastro de colaboradores por empresa (com atalho para gerar recibo salarial), espelho de ponto com cálculo líquido de horas e **memória de cálculo de 13º Salário e Férias (Art. 130 CLT + 1/3 + Abono Pecuniário)**.
- **Configurações (`/configuracoes`)**: Meu Perfil, 2FA (TOTP), Gestão de Usuários/Convites, Auditoria JSON `antes`/`depois` e Tema Claro/Escuro.

### 2. Verificação Automática Executada
- `npm.cmd run typecheck` — sem erros TypeScript (`strict: true`).
- `npm.cmd run lint` — zero erros e zero avisos ESLint.
- `npm.cmd run test` — suíte Vitest cobrindo centavos, CPF/CNPJ, permissões, contratos, DRE de 15 linhas, importação Excel e cálculos CLT de ponto/13º/férias.
- `npm.cmd run build` — build de produção validado.

### 3. Próximos passos

Em 18/12/2026 foram implementados ajustes financeiros por empresa, gráficos de barras, linhas, pizza e ranking, abertura de meses e exportação Excel formatada. As migrações `202612180001_configuracao_financeira.sql` e `202612180002_competencias_financeiras.sql` precisam ser aplicadas ao banco para persistir ajustes e meses em produção. As estimativas são opcionais e começam em zero. A implantação na nuvem permanece pendente.
1. **Flexibilidade por empresa (`DEC-014`) — implementada no código.** Validar as estimativas e o painel de honorários com o responsável.
2. **Implantação Pessoal na Nuvem — Opção A (`DEC-013`) — pendente:**
   - Gerar o script único consolidado `supabase/instalacao_completa.sql` para rodar de uma só vez no Supabase gratuito.
   - Configurar acesso individual exclusivo do Sr. Hilton (`admin` + 2FA) e publicar no link privado da Vercel para uso no computador e no celular.
