-- =============================================================================
-- Labor Consultoria e Recrutação — Fase 1 (Fundação)
-- Schema inicial: perfis, audit_log, triggers, funções de segurança e RLS.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Tipos enumerados
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_type where typname = 'papel_usuario' and typnamespace = 'public'::regnamespace
  ) then
    create type public.papel_usuario as enum ('admin', 'assistente', 'leitura');
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- 2. Tabelas principais da Fase 1
-- -----------------------------------------------------------------------------
create table if not exists public.perfis (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  nome text not null check (char_length(trim(nome)) >= 2),
  email text not null check (char_length(trim(email)) >= 3),
  papel public.papel_usuario not null default 'leitura',
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  arquivado_em timestamptz
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  tabela text not null,
  registro_id uuid,
  acao text not null check (
    acao in ('INSERT', 'UPDATE', 'ARCHIVE', 'RESTORE', 'DELETE', 'LOGIN', 'VIEW_SENSITIVE')
  ),
  antes jsonb,
  depois jsonb,
  criado_em timestamptz not null default now()
);

-- Índices de consulta
create index if not exists idx_perfis_user_id on public.perfis (user_id);
create index if not exists idx_perfis_papel on public.perfis (papel);
create index if not exists idx_perfis_arquivado_em on public.perfis (arquivado_em);
create index if not exists idx_audit_log_tabela_criado_em on public.audit_log (tabela, criado_em desc);
create index if not exists idx_audit_log_user_id on public.audit_log (user_id);

-- -----------------------------------------------------------------------------
-- 3. Funções utilitárias de timestamp, auditoria e permissões
-- -----------------------------------------------------------------------------
create or replace function public.fn_set_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

create or replace function public.fn_meu_papel()
returns public.papel_usuario
language sql
stable
security definer
set search_path = public
as $$
  select papel
  from public.perfis
  where user_id = auth.uid()
    and ativo = true
    and arquivado_em is null
  limit 1;
$$;

create or replace function public.fn_eh_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.fn_meu_papel() = 'admin', false);
$$;

create or replace function public.fn_pode_editar()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.fn_meu_papel() in ('admin', 'assistente'), false);
$$;

create or replace function public.fn_registrar_auditoria()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_acao text;
  v_registro_id uuid;
  v_antes jsonb;
  v_depois jsonb;
begin
  if tg_op = 'INSERT' then
    v_acao := 'INSERT';
    v_registro_id := new.id;
    v_antes := null;
    v_depois := to_jsonb(new);
  elsif tg_op = 'UPDATE' then
    v_registro_id := new.id;
    v_antes := to_jsonb(old);
    v_depois := to_jsonb(new);

    if old.arquivado_em is null and new.arquivado_em is not null then
      v_acao := 'ARCHIVE';
    elsif old.arquivado_em is not null and new.arquivado_em is null then
      v_acao := 'RESTORE';
    else
      v_acao := 'UPDATE';
    end if;
  elsif tg_op = 'DELETE' then
    v_acao := 'DELETE';
    v_registro_id := old.id;
    v_antes := to_jsonb(old);
    v_depois := null;
  end if;

  insert into public.audit_log (user_id, tabela, registro_id, acao, antes, depois)
  values (auth.uid(), tg_table_name, v_registro_id, v_acao, v_antes, v_depois);

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;

create or replace function public.fn_registrar_evento_auditoria(
  p_tabela text,
  p_registro_id uuid default null,
  p_acao text default 'VIEW_SENSITIVE',
  p_detalhes jsonb default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Usuário não autenticado';
  end if;

  if p_acao not in ('LOGIN', 'VIEW_SENSITIVE') then
    raise exception 'Ação não permitida via evento manual';
  end if;

  insert into public.audit_log (user_id, tabela, registro_id, acao, antes, depois)
  values (auth.uid(), p_tabela, p_registro_id, p_acao, null, p_detalhes);
end;
$$;

-- Protege campos sensíveis de perfil contra alteração por usuários não-admin
create or replace function public.fn_proteger_campos_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Operações internas/migrations sem auth.uid() (ex.: SQL Editor / service_role) seguem normalmente
  if auth.uid() is not null and not public.fn_eh_admin() then
    if new.papel is distinct from old.papel
      or new.ativo is distinct from old.ativo
      or new.arquivado_em is distinct from old.arquivado_em
      or new.email is distinct from old.email
      or new.user_id is distinct from old.user_id then
      raise exception 'Apenas administradores podem alterar papel, status ou e-mail do perfil.';
    end if;
  end if;

  return new;
end;
$$;

-- Cria automaticamente um perfil quando um novo usuário é convidado/criado no Auth
create or replace function public.fn_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nome text;
  v_papel_raw text;
  v_papel public.papel_usuario;
begin
  v_nome := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nome'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'usuario@labor.local'), '@', 1)
  );

  v_papel_raw := new.raw_user_meta_data ->> 'papel';
  if v_papel_raw in ('admin', 'assistente', 'leitura') then
    v_papel := v_papel_raw::public.papel_usuario;
  else
    v_papel := 'leitura';
  end if;

  insert into public.perfis (user_id, nome, email, papel)
  values (new.id, v_nome, coalesce(new.email, ''), v_papel)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. Triggers
-- -----------------------------------------------------------------------------
drop trigger if exists trg_perfis_atualizado_em on public.perfis;
create trigger trg_perfis_atualizado_em
before update on public.perfis
for each row execute function public.fn_set_atualizado_em();

drop trigger if exists trg_perfis_proteger_campos on public.perfis;
create trigger trg_perfis_proteger_campos
before update on public.perfis
for each row execute function public.fn_proteger_campos_perfil();

drop trigger if exists trg_perfis_auditoria on public.perfis;
create trigger trg_perfis_auditoria
after insert or update or delete on public.perfis
for each row execute function public.fn_registrar_auditoria();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.fn_handle_new_user();

-- -----------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
alter table public.perfis enable row level security;
alter table public.perfis force row level security;

alter table public.audit_log enable row level security;
alter table public.audit_log force row level security;

-- Políticas de perfis
drop policy if exists "perfis_select_proprio_ou_admin" on public.perfis;
create policy "perfis_select_proprio_ou_admin"
on public.perfis
for select
to authenticated
using (
  user_id = auth.uid()
  or public.fn_eh_admin()
);

drop policy if exists "perfis_insert_admin" on public.perfis;
create policy "perfis_insert_admin"
on public.perfis
for insert
to authenticated
with check (public.fn_eh_admin());

drop policy if exists "perfis_update_proprio_ou_admin" on public.perfis;
create policy "perfis_update_proprio_ou_admin"
on public.perfis
for update
to authenticated
using (
  user_id = auth.uid()
  or public.fn_eh_admin()
)
with check (
  user_id = auth.uid()
  or public.fn_eh_admin()
);

drop policy if exists "perfis_delete_admin" on public.perfis;
create policy "perfis_delete_admin"
on public.perfis
for delete
to authenticated
using (public.fn_eh_admin());

-- Políticas de audit_log (somente leitura para admin; escrita exclusiva por triggers/funções)
drop policy if exists "audit_log_select_admin" on public.audit_log;
create policy "audit_log_select_admin"
on public.audit_log
for select
to authenticated
using (public.fn_eh_admin());

-- Permissões explícitas de execução
revoke all on function public.fn_registrar_evento_auditoria(text, uuid, text, jsonb) from public;
grant execute on function public.fn_registrar_evento_auditoria(text, uuid, text, jsonb) to authenticated;
