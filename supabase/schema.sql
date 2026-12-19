create table if not exists public.journal_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  theme text not null default 'light' check (theme in ('light', 'dark', 'pastel', 'hacker', 'gothic', 'zen', 'lavender', 'sunrise')),
  font_mode text not null default 'default' check (font_mode in ('default', 'adhd', 'dyslexic')),
  journey_started_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  page_id text not null,
  answers jsonb not null default '{}'::jsonb,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, page_id)
);

alter table public.journal_profiles enable row level security;
alter table public.journal_entries enable row level security;

create policy "Users can read their own profile" on public.journal_profiles for select using (auth.uid() = user_id);
create policy "Users can insert their own profile" on public.journal_profiles for insert with check (auth.uid() = user_id);
create policy "Users can update their own profile" on public.journal_profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can read their own entries" on public.journal_entries for select using (auth.uid() = user_id);
create policy "Users can insert their own entries" on public.journal_entries for insert with check (auth.uid() = user_id);
create policy "Users can update their own entries" on public.journal_entries for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own entries" on public.journal_entries for delete using (auth.uid() = user_id);

create index if not exists journal_entries_user_id_idx on public.journal_entries(user_id);

grant select, insert, update on public.journal_profiles to authenticated;
grant select, insert, update, delete on public.journal_entries to authenticated;

alter table public.journal_profiles add column if not exists font_mode text not null default 'default';
alter table public.journal_profiles drop constraint if exists journal_profiles_theme_check;
alter table public.journal_profiles add constraint journal_profiles_theme_check check (theme in ('light', 'dark', 'pastel', 'hacker', 'gothic', 'zen', 'lavender', 'sunrise'));
alter table public.journal_profiles drop constraint if exists journal_profiles_font_mode_check;
alter table public.journal_profiles add constraint journal_profiles_font_mode_check check (font_mode in ('default', 'adhd', 'dyslexic'));

-- Old tabs and offline recovery queues must not restore a previous journey.
alter table public.journal_profiles add column if not exists reset_id uuid;
alter table public.journal_profiles add column if not exists reset_day date;
alter table public.journal_entries add column if not exists reset_id uuid;

create or replace function public.check_journey_version() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare current_id uuid;
begin
  select reset_id into current_id from public.journal_profiles where user_id = new.user_id for share;
  if current_id is distinct from new.reset_id then
    raise exception 'Journey was reset. Refresh before saving.';
  end if;
  return new;
end;
$$;
drop trigger if exists check_journey_version on public.journal_entries;
create trigger check_journey_version before insert or update on public.journal_entries
for each row execute function public.check_journey_version();

create or replace function public.reset_journey(account_id uuid, expected_id uuid, today date)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare next_id uuid := gen_random_uuid();
begin
  if auth.uid() is null or auth.uid() is distinct from account_id or today is null then
    raise exception 'Sign in again';
  end if;
  insert into public.journal_profiles(user_id) values(account_id) on conflict (user_id) do nothing;
  update public.journal_profiles set reset_id = next_id, reset_day = today,
    journey_started_at = now(), updated_at = now()
    where user_id = account_id and reset_id is not distinct from expected_id;
  if not found then raise exception 'Refresh before resetting'; end if;
  delete from public.journal_entries where user_id = account_id;
  return next_id;
end;
$$;
revoke all on function public.reset_journey(uuid,uuid,date) from public, anon;
grant execute on function public.reset_journey(uuid,uuid,date) to authenticated;
