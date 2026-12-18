-- Mantém meses abertos mesmo quando ainda não há lançamentos.
alter table public.empresas
  add column if not exists competencias_financeiras text[] not null default '{}';
