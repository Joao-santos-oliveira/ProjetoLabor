-- =============================================================================
-- Labor Consultoria e Recrutação — Fase 4 (Documentos: Recibos e Relatório Final)
-- Tabelas: recibos, relatorios + triggers + RLS
-- =============================================================================

create table if not exists public.recibos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete restrict,
  colaborador_id uuid,
  numero integer not null check (numero > 0),
  pagador_recebedor text not null check (char_length(trim(pagador_recebedor)) >= 2),
  referente_a text not null check (char_length(trim(referente_a)) >= 2),
  valor_centavos bigint not null check (valor_centavos >= 0),
  data_emissao date not null,
  forma_pagamento text not null default 'PIX',
  pdf_url text,
  observacao text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz
);

create table if not exists public.relatorios (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete restrict,
  titulo text not null check (char_length(trim(titulo)) >= 2),
  periodo_inicio date not null,
  periodo_fim date not null,
  resumo_json jsonb not null default '{}'::jsonb,
  pdf_url text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz,
  constraint relatorios_periodo_valido check (periodo_fim >= periodo_inicio)
);

create index if not exists idx_recibos_empresa on public.recibos (empresa_id, numero desc);
create index if not exists idx_relatorios_empresa on public.relatorios (empresa_id, periodo_fim desc);

drop trigger if exists trg_recibos_atualizado_em on public.recibos;
create trigger trg_recibos_atualizado_em
before update on public.recibos
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_recibos_auditoria on public.recibos;
create trigger trg_recibos_auditoria
after insert or update or delete on public.recibos
for each row execute function public.fn_registrar_auditoria();

drop trigger if exists trg_relatorios_atualizado_em on public.relatorios;
create trigger trg_relatorios_atualizado_em
before update on public.relatorios
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_relatorios_auditoria on public.relatorios;
create trigger trg_relatorios_auditoria
after insert or update or delete on public.relatorios
for each row execute function public.fn_registrar_auditoria();

alter table public.recibos enable row level security;
alter table public.recibos force row level security;

alter table public.relatorios enable row level security;
alter table public.relatorios force row level security;

drop policy if exists "recibos_select_autenticado" on public.recibos;
create policy "recibos_select_autenticado"
on public.recibos for select to authenticated
using (public.fn_meu_papel() is not null);

drop policy if exists "recibos_insert_editor" on public.recibos;
create policy "recibos_insert_editor"
on public.recibos for insert to authenticated
with check (public.fn_pode_editar());

drop policy if exists "recibos_update_editor" on public.recibos;
create policy "recibos_update_editor"
on public.recibos for update to authenticated
using (public.fn_pode_editar())
with check (public.fn_pode_editar());

drop policy if exists "recibos_delete_admin" on public.recibos;
create policy "recibos_delete_admin"
on public.recibos for delete to authenticated
using (public.fn_eh_admin());

drop policy if exists "relatorios_select_autenticado" on public.relatorios;
create policy "relatorios_select_autenticado"
on public.relatorios for select to authenticated
using (public.fn_meu_papel() is not null);

drop policy if exists "relatorios_insert_editor" on public.relatorios;
create policy "relatorios_insert_editor"
on public.relatorios for insert to authenticated
with check (public.fn_pode_editar());

drop policy if exists "relatorios_update_editor" on public.relatorios;
create policy "relatorios_update_editor"
on public.relatorios for update to authenticated
using (public.fn_pode_editar())
with check (public.fn_pode_editar());

drop policy if exists "relatorios_delete_admin" on public.relatorios;
create policy "relatorios_delete_admin"
on public.relatorios for delete to authenticated
using (public.fn_eh_admin());
