begin;
do $$ begin
 if to_regclass('public.plans') is not null then raise exception 'Use separate synthetic project'; end if;
end $$;
create schema pilot;
revoke all on schema pilot from public, anon, authenticated;
set local search_path=pilot,pg_catalog;

create table organisations(id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 2 and 100));
create table branches(id uuid primary key default gen_random_uuid(), organisation uuid not null references organisations, name text not null default 'Main');
create table profiles(id uuid primary key references auth.users, platform_admin boolean not null default false);
create table memberships(
 branch uuid references branches, account uuid references profiles,
 position text not null check(position in ('organisation_admin','hospital_admin','doctor','pharmacist','assistant')),
 suspended boolean not null default false, primary key(branch,account)
);
create index member_lookup on memberships(account,branch);
create table pharmacists(account uuid primary key references profiles, checked_until timestamptz not null, registration_reference text unique not null);
create table audit_logs(id bigint generated always as identity primary key, branch uuid references branches, actor uuid not null references profiles,
 action text not null, subject uuid, occurred timestamptz not null default now());
create index audit_branch on audit_logs(branch,occurred);

create function lockdown() returns void language plpgsql as $$
declare t record;
begin
 for t in select tablename from pg_tables where schemaname='pilot' loop
  execute format('alter table pilot.%I enable row level security',t.tablename);
  execute format('revoke all on table pilot.%I from public,anon,authenticated',t.tablename);
 end loop;
end $$;
select lockdown();

create function identity_id() returns uuid language plpgsql stable as $$
begin
 if not exists(select from auth.users where id=auth.uid() and email_confirmed_at is not null and is_anonymous is false and deleted_at is null and (banned_until is null or banned_until<now()))
 then raise exception 'Confirmed login required'; end if;
 return auth.uid();
end $$;

create function staff(b uuid, allowed text[]) returns uuid language plpgsql as $$
declare u uuid:=identity_id();
begin
 perform 1 from memberships where branch=b and account=u and not suspended and position=any(allowed)
 and (position<>'pharmacist' or exists(select from pharmacists where account=u and checked_until>now())) for share;
 if not found then raise exception 'Access denied'; end if;
 return u;
end $$;

create function public.pilot_identity(op text, payload jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pilot,pg_temp as $$
declare u uuid:=identity_id(); b uuid:=(payload->>'branch')::uuid; o uuid; target_id uuid;
begin
 insert into profiles(id) values(u) on conflict do nothing;
 if op='create' then
  insert into organisations(name) values(trim(payload->>'name')) returning id into o;
  insert into branches(organisation) values(o) returning id into b;
  insert into memberships values(b,u,'organisation_admin',false);
 elsif op in ('add','suspend','restore') then
  perform staff(b,array['organisation_admin']);
  select id into target_id from auth.users where lower(email)=lower(trim(payload->>'email')) and email_confirmed_at is not null and is_anonymous is false;
  if target_id is null or target_id=u then raise exception 'Invalid account'; end if;
  if op='add' then
   if payload->>'position'='organisation_admin' then raise exception 'Invalid position'; end if;
   insert into profiles(id) values(target_id) on conflict do nothing;
   insert into memberships values(b,target_id,payload->>'position',false);
  else
   update memberships set suspended=(op='suspend') where account=target_id and branch=b and position<>'organisation_admin';
   if not found then raise exception 'Missing membership'; end if;
  end if;
 elsif op<>'list' then raise exception 'Unknown operation';
 end if;
 if op<>'list' then insert into audit_logs(branch,actor,action,subject) values(b,u,op,target_id); end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',br.id,'name',org.name,'position',m.position,'branch',br.name))
 from memberships m join branches br on m.branch=br.id join organisations org on br.organisation=org.id
 where m.account=u and not m.suspended),'[]');
end $$;
revoke all on function public.pilot_identity(text,jsonb) from public,anon;
grant execute on function public.pilot_identity(text,jsonb) to authenticated;
commit;
