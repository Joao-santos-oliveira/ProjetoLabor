alter table public.contratos add column if not exists obrigacoes text;
alter table public.lancamentos add column if not exists contrato_id uuid references public.contratos(id) on delete restrict;
create index if not exists idx_lancamentos_contrato_id on public.lancamentos(contrato_id);

alter table public.empresas add column if not exists competencias_arquivadas jsonb not null default '{}';

create or replace function public.arquivar_mes_financeiro(p_empresa uuid, p_mes text)
returns void language plpgsql as $$
declare momento timestamptz := clock_timestamp();
begin
  if p_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' then
    raise exception 'Competência inválida';
  end if;
  if exists (select 1 from public.empresas where id = p_empresa and competencias_arquivadas ? p_mes) then
    raise exception 'Competência já arquivada';
  end if;
  update public.lancamentos set arquivado_em = momento
    where empresa_id = p_empresa and competencia = p_mes and arquivado_em is null;
  update public.notinhas set arquivado_em = momento
    where empresa_id = p_empresa and competencia = p_mes and arquivado_em is null;
  update public.empresas set competencias_financeiras = array_remove(competencias_financeiras, p_mes),
    competencias_arquivadas = jsonb_set(competencias_arquivadas, array[p_mes], to_jsonb(momento))
    where id = p_empresa;
end;
$$;


create or replace function public.restaurar_mes_financeiro(p_empresa uuid, p_mes text)
returns void language plpgsql as $$
declare momento timestamptz;
begin
  select (competencias_arquivadas ->> p_mes)::timestamptz into momento
    from public.empresas where id = p_empresa for update;
  if momento is null then raise exception 'Competência não encontrada'; end if;
  update public.lancamentos set arquivado_em = null
    where empresa_id = p_empresa and competencia = p_mes and arquivado_em = momento;
  update public.notinhas set arquivado_em = null
    where empresa_id = p_empresa and competencia = p_mes and arquivado_em = momento;
  update public.empresas set competencias_financeiras =
    array(select distinct unnest(competencias_financeiras || array[p_mes])),
    competencias_arquivadas = competencias_arquivadas - p_mes where id = p_empresa;
end;
$$;
