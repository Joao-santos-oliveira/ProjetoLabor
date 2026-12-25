insert into public.tipos_consultoria (nome, descricao)
values ('Consultoria Pessoal', 'Consultoria de gestão de pessoas'),
       ('Auditoria', 'Serviços de auditoria')
on conflict (nome) do nothing;
