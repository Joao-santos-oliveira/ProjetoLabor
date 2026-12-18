-- Preferências de apresentação e estimativas financeiras por empresa.
alter table public.empresas
  add column if not exists configuracao_financeira jsonb;
