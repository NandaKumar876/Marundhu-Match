begin;
set local search_path=pilot,pg_catalog;
create table departments(id uuid primary key default gen_random_uuid(),branch uuid not null references branches,
 name text not null check(length(trim(name)) between 1 and 70),unique(branch,name),unique(branch,id));
create table followups(id uuid primary key default gen_random_uuid(),branch uuid not null,department uuid not null,version uuid not null,
 foreign key(branch,department) references departments(branch,id),foreign key(branch,version) references prescription_versions(branch,id),
 recorded_by uuid not null references profiles,created timestamptz default now(),outcome text not null check(outcome in ('requested','contacted','escalated')));
create table subscriptions(branch uuid primary key references branches,trial_end timestamptz not null default now()+interval '14 days',
 tier text check(tier in ('starter','professional','premium')),external_id text unique,status text not null default 'trial',changed bigint not null default 0);
create table payments(id text primary key,subscription text not null references subscriptions(external_id),amount bigint not null check(amount>0),created timestamptz default now());
create table billing_events(id text primary key,created timestamptz default now());
select lockdown();

create function public.pilot_billing(op text,payload jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,pilot,pg_temp as $$
declare b uuid:=(payload->>'branch')::uuid; u uuid:=staff(b,array['organisation_admin','hospital_admin','doctor','pharmacist']);
begin
 if op='department' then
  perform staff(b,array['organisation_admin','hospital_admin']);
  insert into departments(branch,name) values(b,payload->>'name');
 elsif op='followup' then
  perform staff(b,array['doctor','pharmacist']);
  insert into followups(branch,department,version,recorded_by,outcome)
   select b,(payload->>'department')::uuid,version,u,payload->>'outcome' from medication_plans
   where version=(payload->>'version')::uuid and revoked is null;
  if not found then raise exception 'No approved version'; end if;
 elsif op='hospital' then
  return jsonb_build_object('departments',coalesce((select jsonb_agg(d) from departments d where branch=b),'[]'),
   'followups',(select count(*) from followups where branch=b),
   'escalations',(select count(*) from followups where branch=b and outcome='escalated'));
 elsif op='status' then
  perform staff(b,array['organisation_admin']);
  insert into subscriptions(branch) values(b) on conflict do nothing;
  return (select to_jsonb(s)||jsonb_build_object('status',case when status='trial' and trial_end<=now() then 'expired' else status end,
   'versions',(select count(*) from prescription_versions where branch=b),
   'payments',coalesce((select jsonb_agg(p) from payments p where p.subscription=s.external_id),'[]')) from subscriptions s where branch=b);
 else raise exception 'Unknown operation'; end if;
 insert into audit_logs(branch,actor,action) values(b,u,op);
 return null;
end $$;
revoke all on function public.pilot_billing(text,jsonb) from public,anon;
grant execute on function public.pilot_billing(text,jsonb) to authenticated;
commit;
