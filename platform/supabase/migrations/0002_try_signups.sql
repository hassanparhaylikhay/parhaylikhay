-- The form on the front page. The table was first made by hand in the
-- dashboard, so nothing here changes it if it is already there.

create table if not exists public.try_signups (
  id         bigint generated always as identity primary key,
  name       text not null,
  role       text not null,
  email      text not null,
  whatsapp   text not null,
  created_at timestamptz not null default now()
);

-- Names, emails and phone numbers: only the server may read or write them.
alter table public.try_signups enable row level security;
revoke all on public.try_signups from anon, authenticated;
