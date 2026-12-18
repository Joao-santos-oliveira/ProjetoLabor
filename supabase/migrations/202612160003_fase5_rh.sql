-- =============================================================================
-- Labor Consultoria e Recrutação — Fase 5 (RH: Colaboradores e Controle de Ponto)
-- Tabelas: colaboradores, registros_ponto + FK recibos.colaborador_id + RLS
-- =============================================================================

do $$
begin
  if not exists (
    select 1 from pg_type where typname = 'status_colaborador' and typnamespace = 'public'::regnamespace
  ) then
    create type public.status_colaborador as enum ('ativo', 'afastado', 'desligado');
  end if;
end
$$;

create table if not exists public.colaboradores (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete restrict,
  nome text not null check (char_length(trim(nome)) >= 2),
  cargo text not null check (char_length(trim(cargo)) >= 2),
  documento text,
  salario_base_centavos bigint not null check (salario_base_centavos >= 0),
  data_admissao date not null,
  data_demissao date,
  status public.status_colaborador not null default 'ativo',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz,
  constraint colaboradores_datas_validas check (data_demissao is null or data_demissao >= data_admissao)
);

create table if not exists public.registros_ponto (
  id uuid primary key default gen_random_uuid(),
  colaborador_id uuid not null references public.colaboradores (id) on delete restrict,
  data date not null,
  entrada time,
  intervalo_inicio time,
  intervalo_fim time,
  saida time,
  faltou boolean not null default false,
  justificada boolean not null default false,
  observacao text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz
);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'recibos_colaborador_id_fkey'
  ) then
    alter table public.recibos
      add constraint recibos_colaborador_id_fkey
      foreign key (colaborador_id) references public.colaboradores (id) on delete set null;
  end if;
end
$$;

create index if not exists idx_colaboradores_empresa on public.colaboradores (empresa_id);
create index if not exists idx_colaboradores_status on public.colaboradores (status);
create index if not exists idx_registros_ponto_colab_data on public.registros_ponto (colaborador_id, data desc);

drop trigger if exists trg_colaboradores_atualizado_em on public.colaboradores;
create trigger trg_colaboradores_atualizado_em
before update on public.colaboradores
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_colaboradores_auditoria on public.colaboradores;
create trigger trg_colaboradores_auditoria
after insert or update or delete on public.colaboradores
for each row execute function public.fn_registrar_auditoria();

drop trigger if exists trg_registros_ponto_atualizado_em on public.registros_ponto;
create trigger trg_registros_ponto_atualizado_em
before update on public.registros_ponto
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_registros_ponto_auditoria on public.registros_ponto;
create trigger trg_registros_ponto_auditoria
after insert or update or delete on public.registros_ponto
for each row execute function public.fn_registrar_auditoria();

alter table public.colaboradores enable row level security;
alter table public.colaboradores force row level security;

alter table public.registros_ponto enable row level security;
alter table public.registros_ponto force row level security;

drop policy if exists "colaboradores_select_autenticado" on public.colaboradores;
create policy "colaboradores_select_autenticado"
on public.colaboradores for select to authenticated
using (public.fn_meu_papel() is not null);

drop policy if exists "colaboradores_insert_editor" on public.colaboradores;
create policy "colaboradores_insert_editor"
on public.colaboradores for insert to authenticated
with check (public.fn_pode_editar());

drop policy if exists "colaboradores_update_editor" on public.colaboradores;
create policy "colaboradores_update_editor"
on public.colaboradores for update to authenticated
using (public.fn_pode_editar())
with check (public.fn_pode_editar());

drop policy if exists "colaboradores_delete_admin" on public.colaboradores;
create policy "colaboradores_delete_admin"
on public.colaboradores for delete to authenticated
using (public.fn_eh_admin());

drop policy if exists "registros_ponto_select_autenticado" on public.registros_ponto;
create policy "registros_ponto_select_autenticado"
on public.registros_ponto for select to authenticated
using (public.fn_meu_papel() is not null);

drop policy if exists "registros_ponto_insert_editor" on public.registros_ponto;
create policy "registros_ponto_insert_editor"
on public.registros_ponto for insert to authenticated
with check (public.fn_pode_editar());

drop policy if exists "registros_ponto_update_editor" on public.registros_ponto;
create policy "registros_ponto_update_editor"
on public.registros_ponto for update to authenticated
using (public.fn_pode_editar())
with check (public.fn_pode_editar());

drop policy if exists "registros_ponto_delete_admin" on public.registros_ponto;
create policy "registros_ponto_delete_admin"
on public.registros_ponto for delete to authenticated
using (public.fn_eh_admin());
