create table if not exists public.progresso (
  mundo text not null,
  ciclo int not null,
  conta uuid not null,
  nome text not null,
  x real not null,
  y real not null,
  z real not null,
  atualizado timestamptz not null default now(),
  primary key (mundo, ciclo, conta)
);
-- sem políticas: só o servidor (chave secreta) lê e grava
alter table public.progresso enable row level security;
revoke all on public.progresso from anon, authenticated;
grant select, insert, update, delete on public.progresso to service_role;
