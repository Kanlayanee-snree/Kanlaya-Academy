-- Run once in Supabase SQL Editor to prepare PostgreSQL + Storage for Kanlaya Academy

create table if not exists public.portfolio_snapshots (
  id text primary key,
  snapshot jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.portfolio_snapshots enable row level security;

-- Public read access is served through our Express/Vercel API using the service role key;
-- block direct anonymous writes from client browsers.
drop policy if exists "Deny direct anon access" on public.portfolio_snapshots;
create policy "Deny direct anon access"
  on public.portfolio_snapshots
  for all
  using (false)
  with check (false);

-- Create public bucket for uploaded activity images and Resume PDFs
insert into storage.buckets (id, name, public)
values ('portfolio-assets', 'portfolio-assets', true)
on conflict (id) do nothing;
