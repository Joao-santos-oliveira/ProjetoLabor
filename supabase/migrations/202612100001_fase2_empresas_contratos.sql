-- =============================================================================
-- Labor Consultoria e Recrutação — Fase 2 (Empresas e Contratos)
-- Tabelas: tipos_consultoria, empresas, contratos + triggers + RLS + seed base.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Tipos enumerados
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_type where typname = 'status_empresa' and typnamespace = 'public'::regnamespace
  ) then
    create type public.status_empresa as enum ('ativa', 'encerrada');
  end if;

  if not exists (
    select 1 from pg_type where typname = 'status_contrato' and typnamespace = 'public'::regnamespace
  ) then
    create type public.status_contrato as enum ('ativo', 'encerrado', 'renovado');
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- 2. Tabelas
-- -----------------------------------------------------------------------------
create table if not exists public.tipos_consultoria (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (char_length(trim(nome)) >= 2),
  descricao text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz
);

create table if not exists public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(trim(nome)) >= 2),
  proprietario text not null check (char_length(trim(proprietario)) >= 2),
  endereco text not null default '',
  documento text not null check (char_length(regexp_replace(documento, '\D', '', 'g')) in (11, 14)),
  tipo_consultoria_id uuid references public.tipos_consultoria (id) on delete set null,
  status public.status_empresa not null default 'ativa',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz
);

create table if not exists public.contratos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete restrict,
  tipo_consultoria_id uuid references public.tipos_consultoria (id) on delete set null,
  data_inicio date not null,
  data_fim date not null,
  valor_centavos bigint not null check (valor_centavos >= 0),
  status public.status_contrato not null default 'ativo',
  arquivo_url text,
  observacao text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz,
  constraint contratos_datas_validas check (data_fim >= data_inicio)
);

-- Índices
create index if not exists idx_empresas_status on public.empresas (status);
create index if not exists idx_empresas_documento on public.empresas (documento);
create index if not exists idx_empresas_tipo on public.empresas (tipo_consultoria_id);
create index if not exists idx_empresas_arquivado_em on public.empresas (arquivado_em);
create index if not exists idx_contratos_empresa_id on public.contratos (empresa_id);
create index if not exists idx_contratos_data_fim on public.contratos (data_fim);
create index if not exists idx_contratos_status on public.contratos (status);
create index if not exists idx_contratos_arquivado_em on public.contratos (arquivado_em);

-- -----------------------------------------------------------------------------
-- 3. Triggers de atualizado_em e auditoria automática
-- -----------------------------------------------------------------------------
drop trigger if exists trg_tipos_consultoria_atualizado_em on public.tipos_consultoria;
create trigger trg_tipos_consultoria_atualizado_em
before update on public.tipos_consultoria
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_tipos_consultoria_auditoria on public.tipos_consultoria;
create trigger trg_tipos_consultoria_auditoria
after insert or update or delete on public.tipos_consultoria
for each row execute function public.fn_registrar_auditoria();

drop trigger if exists trg_empresas_atualizado_em on public.empresas;
create trigger trg_empresas_atualizado_em
before update on public.empresas
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_empresas_auditoria on public.empresas;
create trigger trg_empresas_auditoria
after insert or update or delete on public.empresas
for each row execute function public.fn_registrar_auditoria();

drop trigger if exists trg_contratos_atualizado_em on public.contratos;
create trigger trg_contratos_atualizado_em
before update on public.contratos
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_contratos_auditoria on public.contratos;
create trigger trg_contratos_auditoria
after insert or update or delete on public.contratos
for each row execute function public.fn_registrar_auditoria();

-- -----------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
alter table public.tipos_consultoria enable row level security;
alter table public.tipos_consultoria force row level security;

alter table public.empresas enable row level security;
alter table public.empresas force row level security;

alter table public.contratos enable row level security;
alter table public.contratos force row level security;

-- tipos_consultoria
drop policy if exists "tipos_consultoria_select_autenticado" on public.tipos_consultoria;
create policy "tipos_consultoria_select_autenticado"
on public.tipos_consultoria for select to authenticated
using (public.fn_meu_papel() is not null);

drop policy if exists "tipos_consultoria_insert_editor" on public.tipos_consultoria;
create policy "tipos_consultoria_insert_editor"
on public.tipos_consultoria for insert to authenticated
with check (public.fn_pode_editar());

drop policy if exists "tipos_consultoria_update_editor" on public.tipos_consultoria;
create policy "tipos_consultoria_update_editor"
on public.tipos_consultoria for update to authenticated
using (public.fn_pode_editar())
with check (public.fn_pode_editar());

drop policy if exists "tipos_consultoria_delete_admin" on public.tipos_consultoria;
create policy "tipos_consultoria_delete_admin"
on public.tipos_consultoria for delete to authenticated
using (public.fn_eh_admin());

-- empresas
drop policy if exists "empresas_select_autenticado" on public.empresas;
create policy "empresas_select_autenticado"
on public.empresas for select to authenticated
using (public.fn_meu_papel() is not null);

drop policy if exists "empresas_insert_editor" on public.empresas;
create policy "empresas_insert_editor"
on public.empresas for insert to authenticated
with check (public.fn_pode_editar());

drop policy if exists "empresas_update_editor" on public.empresas;
create policy "empresas_update_editor"
on public.empresas for update to authenticated
using (public.fn_pode_editar())
with check (public.fn_pode_editar());

drop policy if exists "empresas_delete_admin" on public.empresas;
create policy "empresas_delete_admin"
on public.empresas for delete to authenticated
using (public.fn_eh_admin());

-- contratos
drop policy if exists "contratos_select_autenticado" on public.contratos;
create policy "contratos_select_autenticado"
on public.contratos for select to authenticated
using (public.fn_meu_papel() is not null);

drop policy if exists "contratos_insert_editor" on public.contratos;
create policy "contratos_insert_editor"
on public.contratos for insert to authenticated
with check (public.fn_pode_editar());

drop policy if exists "contratos_update_editor" on public.contratos;
create policy "contratos_update_editor"
on public.contratos for update to authenticated
using (public.fn_pode_editar())
with check (public.fn_pode_editar());

drop policy if exists "contratos_delete_admin" on public.contratos;
create policy "contratos_delete_admin"
on public.contratos for delete to authenticated
using (public.fn_eh_admin());

-- -----------------------------------------------------------------------------
-- 5. Tipos iniciais de consultoria (idempotente)
-- -----------------------------------------------------------------------------
insert into public.tipos_consultoria (nome, descricao)
values
  ('Gestão Empresarial', 'Acompanhamento estratégico, processos e indicadores gerenciais.'),
  ('Financeira & DRE', 'Organização de receitas, despesas, planilha RXD e fechamento de DRE.'),
  ('RH & Recrutamento', 'Seleção de talentos, controle de ponto, folha e rotinas de pessoal.'),
  ('Consultoria Completa', 'Pacote integrado de gestão, financeiro e recursos humanos.')
on conflict (nome) do nothing;

