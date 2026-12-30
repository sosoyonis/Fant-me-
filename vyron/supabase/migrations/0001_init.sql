-- VYRON : schéma initial. À exécuter dans l'éditeur SQL de Supabase ou avec « supabase db push ».
-- Principe : chaque ligne appartient à un utilisateur et n'est visible que par lui (RLS).

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null default '',
  answers jsonb,
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null check (plan in ('monthly', 'quarterly', 'yearly')),
  status text not null check (status in ('simulated', 'active', 'canceled')),
  provider text not null check (provider in ('simulation', 'stripe')),
  started_at timestamptz not null,
  ends_at timestamptz not null
);

create table public.favorites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.ideas (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  category text not null, title text not null, concept text not null, hook text not null,
  steps jsonb not null, editing text not null, overlay text not null, caption text not null,
  duration integer not null, difficulty smallint not null check (difficulty between 1 and 3),
  goal text not null, hashtags jsonb not null, source text not null,
  primary key (user_id, id)
);

create table public.scripts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  idea_id text, params jsonb not null, content jsonb not null, source text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.posts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  title text not null, date date not null, time text not null, category text not null,
  script_id text, notes text not null default '', published boolean not null default false,
  views bigint check (views >= 0), likes bigint check (likes >= 0), comments bigint check (comments >= 0),
  shares bigint check (shares >= 0), followers bigint,
  primary key (user_id, id)
);
create index posts_by_date on public.posts (user_id, date);

create table public.completions (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  day smallint not null, checked jsonb not null default '[]', completed_at timestamptz,
  primary key (user_id, id)
);

create table public.xp (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  amount integer not null, label text not null, created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.messages (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  role text not null check (role in ('user', 'assistant')), content text not null, source text,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Profil créé automatiquement à l'inscription.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'name', ''), 80));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Sécurité : chacun ne lit et n'écrit que ses propres lignes.
alter table public.profiles enable row level security;
create policy "profil : lecture" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profil : modification" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Abonnement : lecture seule. Seul le serveur (clé service_role) peut l'écrire.
alter table public.subscriptions enable row level security;
create policy "abonnement : lecture" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['favorites', 'ideas', 'scripts', 'posts', 'completions', 'xp', 'messages'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "propriétaire" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

grant select, insert, update, delete on public.favorites, public.ideas, public.scripts, public.posts, public.completions, public.xp, public.messages to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.subscriptions to authenticated;
grant all on all tables in schema public to service_role;
