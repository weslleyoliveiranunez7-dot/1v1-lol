-- Cole tudo no SQL Editor do Supabase e clique em Run
create table public.perfis(id uuid primary key references auth.users on delete cascade, nome text not null default 'Jogador',
  moedas int not null default 100 check(moedas>=0), dia date not null default current_date, ganho int not null default 0, ultimo timestamptz);
create table public.ofertas(id bigint generated always as identity primary key, vendedor uuid not null references perfis on delete cascade,
  arma int not null check(arma in(4,5,6,8)), preco int not null check(preco between 10 and 1000), skin jsonb not null, unique(vendedor,arma));
create table public.compras(comprador uuid not null references perfis on delete cascade, marca text not null, arma int not null,
  nome text not null, skin jsonb not null, quando timestamptz not null default now(), primary key(comprador,marca));
-- ninguém acessa as tabelas direto: só pelas funções abaixo
alter table public.perfis enable row level security;
alter table public.ofertas enable row level security;
alter table public.compras enable row level security;

create function public.entrar(p_nome text) returns void language sql security definer set search_path=public as $$
  insert into perfis(id,nome) values(auth.uid(),left(coalesce(nullif(trim(p_nome),''),'Jogador'),12))
  on conflict(id) do update set nome=excluded.nome $$;

create function public.loja() returns jsonb language sql security definer set search_path=public as $$
  select jsonb_build_object(
    'moedas',(select moedas from perfis where id=auth.uid()),
    'ofertas',coalesce((select jsonb_agg(x) from(select o.id,o.arma,o.preco,o.skin,p.nome,o.vendedor=auth.uid() as minha,
       exists(select 1 from compras c where c.comprador=auth.uid() and c.marca=md5(o.vendedor::text||o.arma||o.skin::text)) as comprada
       from ofertas o join perfis p on p.id=o.vendedor order by (o.vendedor=auth.uid()) desc,o.id desc limit 40)x),'[]'),
    'compras',coalesce((select jsonb_agg(y) from(select arma,nome,skin from compras where comprador=auth.uid() order by quando desc limit 20)y),'[]')) $$;

create function public.vender(p_arma int,p_preco int,p_skin jsonb) returns void language plpgsql security definer set search_path=public as $$
begin
  if octet_length(p_skin::text)>200000 then raise exception 'Skin grande demais'; end if;
  insert into ofertas(vendedor,arma,preco,skin) values(auth.uid(),p_arma,p_preco,p_skin)
  on conflict(vendedor,arma) do update set preco=excluded.preco,skin=excluded.skin;
end $$;

create function public.retirar(p_arma int) returns void language sql security definer set search_path=public as $$
  delete from ofertas where vendedor=auth.uid() and arma=p_arma $$;

create function public.comprar(p_oferta bigint,p_preco int) returns void language plpgsql security definer set search_path=public as $$
declare o ofertas;
begin
  select * into o from ofertas where id=p_oferta for update;
  if not found or o.preco<>p_preco then raise exception 'A oferta mudou'; end if;
  if o.vendedor=auth.uid() then raise exception 'Essa oferta é sua'; end if;
  insert into compras(comprador,marca,arma,nome,skin) select auth.uid(),md5(o.vendedor::text||o.arma||o.skin::text),o.arma,p.nome,o.skin from perfis p where p.id=o.vendedor;
  update perfis set moedas=moedas-o.preco where id=auth.uid() and moedas>=o.preco;
  if not found then raise exception 'Moedas insuficientes'; end if;
  update perfis set moedas=moedas+o.preco where id=o.vendedor;
end $$;

-- o jogo é P2P, então o servidor não confere abates: limita o ritmo e o total por dia
create function public.ganhar(p_tipo text) returns void language plpgsql security definer set search_path=public as $$
declare n int:=case p_tipo when 'vitoria' then 50 when 'abate' then 20 else 0 end;
begin
  update perfis set moedas=moedas+n, ganho=case when dia=current_date then ganho else 0 end+n, dia=current_date, ultimo=clock_timestamp()
  where id=auth.uid() and (dia<>current_date or ganho+n<=600) and (ultimo is null or clock_timestamp()-ultimo>interval '3 seconds');
end $$;

revoke execute on function public.entrar(text),public.loja(),public.vender(int,int,jsonb),public.retirar(int),public.comprar(bigint,int),public.ganhar(text) from public,anon;
grant execute on function public.entrar(text),public.loja(),public.vender(int,int,jsonb),public.retirar(int),public.comprar(bigint,int),public.ganhar(text) to authenticated;
