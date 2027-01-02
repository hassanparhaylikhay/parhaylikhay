-- How often a visitor may do something (lib/rate-limit.ts). The key is a
-- fingerprint, never an address.

create table if not exists public.turns (
  key   text primary key,
  n     integer not null,
  until timestamptz not null
);

alter table public.turns enable row level security;
revoke all on public.turns from anon, authenticated;

-- One more go for this key: true while there are at most p_max in p_seconds.
create or replace function public.take_turn(p_key text, p_max integer, p_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  insert into public.turns as t (key, n, until)
  values (p_key, 1, now() + make_interval(secs => p_seconds))
  on conflict (key) do update
    set n     = case when t.until < now() then 1 else t.n + 1 end,
        until = case when t.until < now() then excluded.until else t.until end
  returning n into v_n;

  -- old rows go, a few at a time
  delete from public.turns where key in (select key from public.turns where until < now() - interval '1 day' limit 20);

  return v_n <= p_max;
end;
$$;

revoke all on function public.take_turn(text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_turn(text, integer, integer) to service_role;
