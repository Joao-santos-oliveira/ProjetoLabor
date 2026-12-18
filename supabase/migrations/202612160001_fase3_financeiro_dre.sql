-- =============================================================================
-- Labor Consultoria e Recrutação — Fase 3 (Financeiro, Planilhas, ENT x SAI e DRE)
-- Tabelas: categorias, contas_bancarias, lancamentos, notinhas + vw_dre_mensal
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Tipos enumerados
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_type where typname = 'tipo_lancamento' and typnamespace = 'public'::regnamespace
  ) then
    create type public.tipo_lancamento as enum ('receita', 'despesa');
  end if;

  if not exists (
    select 1 from pg_type where typname = 'grupo_dre' and typnamespace = 'public'::regnamespace
  ) then
    create type public.grupo_dre as enum (
      'receita_bruta',
      'imposto_receita',
      'deducao_receita',
      'custo_operacional',
      'despesa_operacional',
      'depreciacao',
      'receita_financeira',
      'despesa_financeira',
      'tributo_lucro'
    );
  end if;

  if not exists (
    select 1 from pg_type where typname = 'forma_pagamento' and typnamespace = 'public'::regnamespace
  ) then
    create type public.forma_pagamento as enum (
      'pix',
      'dinheiro',
      'cartao_credito',
      'cartao_debito',
      'boleto',
      'cheque',
      'deposito',
      'notinha',
      'outro'
    );
  end if;

  if not exists (
    select 1 from pg_type where typname = 'status_lancamento' and typnamespace = 'public'::regnamespace
  ) then
    create type public.status_lancamento as enum ('pago', 'pendente');
  end if;

  if not exists (
    select 1 from pg_type where typname = 'tipo_notinha' and typnamespace = 'public'::regnamespace
  ) then
    create type public.tipo_notinha as enum ('a_prazo', 'pagamento');
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- 2. Tabelas
-- -----------------------------------------------------------------------------
create table if not exists public.categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (char_length(trim(nome)) >= 2),
  tipo public.tipo_lancamento not null,
  grupo_dre public.grupo_dre not null,
  padrao boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz
);

create table if not exists public.contas_bancarias (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete restrict,
  nome text not null check (char_length(trim(nome)) >= 2),
  banco text not null default '',
  numero_conta text not null default '',
  responsavel text not null default '',
  saldo_inicial_centavos bigint not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz
);

create table if not exists public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete restrict,
  categoria_id uuid not null references public.categorias (id) on delete restrict,
  conta_bancaria_id uuid references public.contas_bancarias (id) on delete set null,
  tipo public.tipo_lancamento not null,
  data_lancamento date not null,
  competencia text not null check (competencia ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  descricao text not null check (char_length(trim(descricao)) >= 2),
  favorecido text not null default '',
  valor_centavos bigint not null check (valor_centavos >= 0),
  forma_pagamento public.forma_pagamento not null default 'pix',
  status public.status_lancamento not null default 'pago',
  parcela text,
  observacao text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz
);

create table if not exists public.notinhas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete restrict,
  data_lancamento date not null,
  competencia text not null check (competencia ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  cliente_descricao text not null check (char_length(trim(cliente_descricao)) >= 2),
  tipo public.tipo_notinha not null default 'a_prazo',
  valor_centavos bigint not null check (valor_centavos >= 0),
  observacao text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz
);

-- Índices
create index if not exists idx_categorias_grupo_dre on public.categorias (grupo_dre);
create index if not exists idx_contas_bancarias_empresa on public.contas_bancarias (empresa_id);
create index if not exists idx_lancamentos_empresa_comp on public.lancamentos (empresa_id, competencia);
create index if not exists idx_lancamentos_data on public.lancamentos (data_lancamento);
create index if not exists idx_lancamentos_categoria on public.lancamentos (categoria_id);
create index if not exists idx_lancamentos_arquivado on public.lancamentos (arquivado_em);
create index if not exists idx_notinhas_empresa_comp on public.notinhas (empresa_id, competencia);

-- -----------------------------------------------------------------------------
-- 3. View automática da DRE por competência e caixa
-- -----------------------------------------------------------------------------
create or replace view public.vw_dre_mensal
with (security_invoker = true) as
select
  l.empresa_id,
  l.competencia,
  to_char(l.data_lancamento, 'YYYY-MM') as mes_caixa,
  c.grupo_dre,
  c.id as categoria_id,
  c.nome as categoria_nome,
  l.status,
  sum(l.valor_centavos)::bigint as total_centavos
from public.lancamentos l
join public.categorias c on c.id = l.categoria_id
where l.arquivado_em is null
group by
  l.empresa_id,
  l.competencia,
  to_char(l.data_lancamento, 'YYYY-MM'),
  c.grupo_dre,
  c.id,
  c.nome,
  l.status;

-- -----------------------------------------------------------------------------
-- 4. Triggers de atualizado_em e auditoria
-- -----------------------------------------------------------------------------
drop trigger if exists trg_categorias_atualizado_em on public.categorias;
create trigger trg_categorias_atualizado_em
before update on public.categorias
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_categorias_auditoria on public.categorias;
create trigger trg_categorias_auditoria
after insert or update or delete on public.categorias
for each row execute function public.fn_registrar_auditoria();

drop trigger if exists trg_contas_bancarias_atualizado_em on public.contas_bancarias;
create trigger trg_contas_bancarias_atualizado_em
before update on public.contas_bancarias
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_contas_bancarias_auditoria on public.contas_bancarias;
create trigger trg_contas_bancarias_auditoria
after insert or update or delete on public.contas_bancarias
for each row execute function public.fn_registrar_auditoria();

drop trigger if exists trg_lancamentos_atualizado_em on public.lancamentos;
create trigger trg_lancamentos_atualizado_em
before update on public.lancamentos
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_lancamentos_auditoria on public.lancamentos;
create trigger trg_lancamentos_auditoria
after insert or update or delete on public.lancamentos
for each row execute function public.fn_registrar_auditoria();

drop trigger if exists trg_notinhas_atualizado_em on public.notinhas;
create trigger trg_notinhas_atualizado_em
before update on public.notinhas
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_notinhas_auditoria on public.notinhas;
create trigger trg_notinhas_auditoria
after insert or update or delete on public.notinhas
for each row execute function public.fn_registrar_auditoria();

-- -----------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
alter table public.categorias enable row level security;
alter table public.categorias force row level security;

alter table public.contas_bancarias enable row level security;
alter table public.contas_bancarias force row level security;

alter table public.lancamentos enable row level security;
alter table public.lancamentos force row level security;

alter table public.notinhas enable row level security;
alter table public.notinhas force row level security;

-- categorias
drop policy if exists "categorias_select_autenticado" on public.categorias;
create policy "categorias_select_autenticado"
on public.categorias for select to authenticated
using (public.fn_meu_papel() is not null);

drop policy if exists "categorias_insert_editor" on public.categorias;
create policy "categorias_insert_editor"
on public.categorias for insert to authenticated
with check (public.fn_pode_editar());

drop policy if exists "categorias_update_editor" on public.categorias;
create policy "categorias_update_editor"
on public.categorias for update to authenticated
using (public.fn_pode_editar())
with check (public.fn_pode_editar());

drop policy if exists "categorias_delete_admin" on public.categorias;
create policy "categorias_delete_admin"
on public.categorias for delete to authenticated
using (public.fn_eh_admin());

-- contas_bancarias
drop policy if exists "contas_bancarias_select_autenticado" on public.contas_bancarias;
create policy "contas_bancarias_select_autenticado"
on public.contas_bancarias for select to authenticated
using (public.fn_meu_papel() is not null);

drop policy if exists "contas_bancarias_insert_editor" on public.contas_bancarias;
create policy "contas_bancarias_insert_editor"
on public.contas_bancarias for insert to authenticated
with check (public.fn_pode_editar());

drop policy if exists "contas_bancarias_update_editor" on public.contas_bancarias;
create policy "contas_bancarias_update_editor"
on public.contas_bancarias for update to authenticated
using (public.fn_pode_editar())
with check (public.fn_pode_editar());

drop policy if exists "contas_bancarias_delete_admin" on public.contas_bancarias;
create policy "contas_bancarias_delete_admin"
on public.contas_bancarias for delete to authenticated
using (public.fn_eh_admin());

-- lancamentos
drop policy if exists "lancamentos_select_autenticado" on public.lancamentos;
create policy "lancamentos_select_autenticado"
on public.lancamentos for select to authenticated
using (public.fn_meu_papel() is not null);

drop policy if exists "lancamentos_insert_editor" on public.lancamentos;
create policy "lancamentos_insert_editor"
on public.lancamentos for insert to authenticated
with check (public.fn_pode_editar());

drop policy if exists "lancamentos_update_editor" on public.lancamentos;
create policy "lancamentos_update_editor"
on public.lancamentos for update to authenticated
using (public.fn_pode_editar())
with check (public.fn_pode_editar());

drop policy if exists "lancamentos_delete_admin" on public.lancamentos;
create policy "lancamentos_delete_admin"
on public.lancamentos for delete to authenticated
using (public.fn_eh_admin());

-- notinhas
drop policy if exists "notinhas_select_autenticado" on public.notinhas;
create policy "notinhas_select_autenticado"
on public.notinhas for select to authenticated
using (public.fn_meu_papel() is not null);

drop policy if exists "notinhas_insert_editor" on public.notinhas;
create policy "notinhas_insert_editor"
on public.notinhas for insert to authenticated
with check (public.fn_pode_editar());

drop policy if exists "notinhas_update_editor" on public.notinhas;
create policy "notinhas_update_editor"
on public.notinhas for update to authenticated
using (public.fn_pode_editar())
with check (public.fn_pode_editar());

drop policy if exists "notinhas_delete_admin" on public.notinhas;
create policy "notinhas_delete_admin"
on public.notinhas for delete to authenticated
using (public.fn_eh_admin());

-- -----------------------------------------------------------------------------
-- 6. Plano de Categorias padrão (baseado nas planilhas reais da Labor)
-- -----------------------------------------------------------------------------
insert into public.categorias (nome, tipo, grupo_dre, padrao)
values
  ('Vendas de Produtos e Mercadorias', 'receita', 'receita_bruta', true),
  ('Prestação de Serviços e Projetos', 'receita', 'receita_bruta', true),
  ('Hospedagem e Diárias', 'receita', 'receita_bruta', true),
  ('Compra de Animais e Insumos Rurais', 'despesa', 'custo_operacional', true),
  ('Combustível e Transporte', 'despesa', 'despesa_operacional', true),
  ('Despesas e Compras da Pousada', 'despesa', 'despesa_operacional', true),
  ('Recebimento de Notinhas / Crediário', 'receita', 'receita_bruta', true),
  ('Simples Nacional / DARF sobre Vendas', 'despesa', 'imposto_receita', true),
  ('Taxas de Cartão e Maquininha', 'despesa', 'deducao_receita', true),
  ('Comissões sobre Vendas', 'despesa', 'deducao_receita', true),
  ('Fornecedores e Mercadorias (CMV / CPV)', 'despesa', 'custo_operacional', true),
  ('Insumos e Compras Operacionais', 'despesa', 'custo_operacional', true),
  ('Recursos Humanos e Pagamento de Colaboradores', 'despesa', 'despesa_operacional', true),
  ('Consultoria Labor', 'despesa', 'despesa_operacional', true),
  ('Aluguel e Condomínio', 'despesa', 'despesa_operacional', true),
  ('Energia Elétrica e Água', 'despesa', 'despesa_operacional', true),
  ('Internet, Telefonia e Sistemas', 'despesa', 'despesa_operacional', true),
  ('Marketing e Comercial', 'despesa', 'despesa_operacional', true),
  ('Despesas Fixas e Gerais', 'despesa', 'despesa_operacional', true),
  ('Depreciação de Veículos e Máquinas', 'despesa', 'depreciacao', true),
  ('Rendimentos e Receitas Financeiras', 'receita', 'receita_financeira', true),
  ('Tarifas Bancárias e Juros', 'despesa', 'despesa_financeira', true),
  ('IRPJ e CSLL sobre o Lucro', 'despesa', 'tributo_lucro', true)
on conflict (nome) do nothing;
