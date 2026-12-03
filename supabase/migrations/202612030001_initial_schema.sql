create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  xp integer not null default 0 check (xp >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_activity_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_leaderboard_xp_idx on public.profiles(xp desc,created_at asc);

create table if not exists public.challenges (
  id text primary key,
  title text not null,
  category text not null,
  difficulty text not null check (difficulty in ('Easy','Medium','Hard')),
  summary text not null,
  function_signature text not null,
  starter_code text not null,
  examples jsonb not null default '[]'::jsonb,
  constraints jsonb not null default '[]'::jsonb,
  xp integer not null check (xp > 0),
  acceptance_rate numeric(5,2) not null default 0,
  ordinal integer not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  challenge_id text not null references public.challenges(id),
  source_code text not null check (length(source_code) <= 20000),
  status text not null check (status in ('accepted','wrong_answer','error','timeout')),
  passed_tests integer not null default 0 check (passed_tests >= 0),
  total_tests integer not null default 0 check (total_tests >= 0),
  runtime_ms numeric(10,2),
  created_at timestamptz not null default now()
);
create index if not exists submissions_user_created_idx on public.submissions(user_id,created_at desc);

create table if not exists public.user_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  challenge_id text not null references public.challenges(id),
  solved boolean not null default false,
  attempts integer not null default 0 check (attempts >= 0),
  best_runtime_ms numeric(10,2),
  solved_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key(user_id,challenge_id)
);

create table if not exists public.achievements (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null default 'award',
  xp_reward integer not null default 0,
  criteria jsonb not null default '{}'::jsonb
);
create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id text not null references public.achievements(id),
  earned_at timestamptz not null default now(),
  primary key(user_id,achievement_id)
);

alter table public.profiles enable row level security;
alter table public.challenges enable row level security;
alter table public.submissions enable row level security;
alter table public.user_progress enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;

create policy "Profiles are readable by owner" on public.profiles for select using (auth.uid() = id);
create policy "Users create own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Active challenges are public" on public.challenges for select using (active);
create policy "Users read own submissions" on public.submissions for select using (auth.uid() = user_id);
create policy "Users add own submissions" on public.submissions for insert with check (auth.uid() = user_id);
create policy "Users read own progress" on public.user_progress for select using (auth.uid() = user_id);
create policy "Users add own progress" on public.user_progress for insert with check (auth.uid() = user_id);
create policy "Users update own progress" on public.user_progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Achievements are public" on public.achievements for select using (true);
create policy "Users read own earned achievements" on public.user_achievements for select using (auth.uid() = user_id);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,display_name,username) values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name',split_part(new.email,'@',1)),
    nullif(new.raw_user_meta_data->>'username','')
  ) on conflict(id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

-- Submission and progress writes are performed by the authenticated judge service only.
drop policy if exists "Users add own submissions" on public.submissions;
drop policy if exists "Users add own progress" on public.user_progress;
drop policy if exists "Users update own progress" on public.user_progress;
revoke update on public.profiles from authenticated;
grant update(username,display_name,avatar_url,updated_at) on public.profiles to authenticated;

create or replace function public.record_judged_submission(
  p_user_id uuid,p_challenge_id text,p_source_code text,p_status text,
  p_passed integer,p_total integer,p_runtime_ms numeric,p_xp integer
) returns void language plpgsql security definer set search_path=public as $$
declare first_solve boolean;
declare updated_streak integer;
begin
  if p_status not in ('accepted','wrong_answer','error','timeout') then raise exception 'invalid status'; end if;
  perform 1 from public.profiles where id=p_user_id for update;
  select solved into first_solve from public.user_progress where user_id=p_user_id and challenge_id=p_challenge_id;
  first_solve := p_status='accepted' and coalesce(first_solve,false)=false;
  insert into public.submissions(user_id,challenge_id,source_code,status,passed_tests,total_tests,runtime_ms)
  values(p_user_id,p_challenge_id,p_source_code,p_status,p_passed,p_total,p_runtime_ms);
  insert into public.user_progress(user_id,challenge_id,solved,attempts,best_runtime_ms,solved_at,updated_at)
  values(p_user_id,p_challenge_id,p_status='accepted',1,case when p_status='accepted' then p_runtime_ms end,case when p_status='accepted' then now() end,now())
  on conflict(user_id,challenge_id) do update set
    solved=public.user_progress.solved or excluded.solved,
    attempts=public.user_progress.attempts+1,
    best_runtime_ms=case when excluded.solved then least(coalesce(public.user_progress.best_runtime_ms,excluded.best_runtime_ms),excluded.best_runtime_ms) else public.user_progress.best_runtime_ms end,
    solved_at=coalesce(public.user_progress.solved_at,excluded.solved_at),updated_at=now();
  if p_status='accepted' then
    update public.profiles set xp=xp+case when first_solve then p_xp else 0 end,
      current_streak=case when last_activity_date=current_date then current_streak when last_activity_date=current_date-1 then current_streak+1 else 1 end,
      longest_streak=greatest(longest_streak,case when last_activity_date=current_date then current_streak when last_activity_date=current_date-1 then current_streak+1 else 1 end),
      last_activity_date=current_date,updated_at=now() where id=p_user_id returning current_streak into updated_streak;
    if updated_streak >= 3 then
      insert into public.user_achievements(user_id,achievement_id) values(p_user_id,'on-a-roll') on conflict do nothing;
    end if;
    if first_solve then
      insert into public.user_achievements(user_id,achievement_id) values(p_user_id,'first-steps') on conflict do nothing;
      if (select count(*) from public.user_progress p join public.challenges c on c.id=p.challenge_id where p.user_id=p_user_id and p.solved and c.category='Transformations') >= 5 then
        insert into public.user_achievements(user_id,achievement_id) values(p_user_id,'frame-of-reference') on conflict do nothing;
      end if;
      if (select count(*) from public.user_progress where user_id=p_user_id and solved) >= 10 then
        insert into public.user_achievements(user_id,achievement_id) values(p_user_id,'robotics-ready') on conflict do nothing;
      end if;
    end if;
  end if;
end; $$;
revoke all on function public.record_judged_submission(uuid,text,text,text,integer,integer,numeric,integer) from public,anon,authenticated;
grant execute on function public.record_judged_submission(uuid,text,text,text,integer,integer,numeric,integer) to service_role;

insert into public.achievements(id,name,description,icon,xp_reward,criteria) values
('first-steps','First Steps','Solve your first challenge','target',25,'{"solved":1}'),
('on-a-roll','On a Roll','Build a 3-day streak','flame',50,'{"streak":3}'),
('frame-of-reference','Frame of Reference','Solve 5 transformation challenges','scan-line',100,'{"category":"Transformations","solved":5}'),
('robotics-ready','Robotics Ready','Complete 10 challenges','trophy',200,'{"solved":10}')
on conflict(id) do nothing;
