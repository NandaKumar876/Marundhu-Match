-- Database foundation. Client adapter and pairing redemption are not yet connected.
create table public.plans (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id),
 status text not null check(status in ('draft','active','expired')), version integer not null default 1 check(version>0),
 language text not null default 'ta' check(language='ta'), created_at timestamptz not null default now(), valid_until timestamptz not null
);
create table public.packs (
 id uuid primary key default gen_random_uuid(), plan_id uuid not null references public.plans(id) on delete cascade,
 qr_token uuid not null unique default gen_random_uuid(), fictional_name text not null check(fictional_name in ('Demo Alpha','Demo Beta')),
 shape text not null check(shape in ('circle','triangle')), color text not null check(color in ('orange','blue')),
 quantity integer not null check(quantity between 1 and 3), time_slot text not null check(time_slot in ('morning','afternoon','night')),
 duration_days integer not null check(duration_days between 1 and 7)
);
create table public.sessions (
 id uuid primary key default gen_random_uuid(), plan_id uuid not null references public.plans(id) on delete cascade,
 patient_user_id uuid references auth.users(id), pairing_token_hash text unique, pairing_expires_at timestamptz,
 started_at timestamptz not null default now(), completed_at timestamptz, assistance_required boolean not null default false
);
create table public.events (
 id uuid primary key, session_id uuid not null references public.sessions(id) on delete cascade,
 event_type text not null check(event_type in ('answer','scan','help','complete')), question_type text check(question_type in ('packet','quantity','timing')),
 correct boolean, attempt_number integer not null check(attempt_number>0), created_at timestamptz not null default now()
);
create index packs_plan_idx on public.packs(plan_id);
create index sessions_plan_idx on public.sessions(plan_id);
create index events_session_idx on public.events(session_id,created_at);
alter table public.plans enable row level security;
alter table public.packs enable row level security;
alter table public.sessions enable row level security;
alter table public.events enable row level security;
create policy owner_plans on public.plans for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy owner_packs on public.packs for all to authenticated using(exists(select 1 from public.plans p where p.id=plan_id and p.owner_id=auth.uid())) with check(exists(select 1 from public.plans p where p.id=plan_id and p.owner_id=auth.uid()));
create policy owner_sessions on public.sessions for all to authenticated using(exists(select 1 from public.plans p where p.id=plan_id and p.owner_id=auth.uid())) with check(exists(select 1 from public.plans p where p.id=plan_id and p.owner_id=auth.uid()));
create policy patient_sessions on public.sessions for select to authenticated using(patient_user_id=auth.uid());
create policy patient_packs on public.packs for select to authenticated using(exists(select 1 from public.sessions s where s.plan_id=packs.plan_id and s.patient_user_id=auth.uid()));
create policy read_events on public.events for select to authenticated using(exists(select 1 from public.sessions s where s.id=session_id));
create policy insert_events on public.events for insert to authenticated with check(exists(select 1 from public.sessions s where s.id=session_id and s.patient_user_id=auth.uid()));
alter publication supabase_realtime add table public.events, public.sessions;