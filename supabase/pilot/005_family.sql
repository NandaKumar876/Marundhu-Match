begin;
set local search_path=pilot,pg_catalog;
create table caregiver_permissions(id uuid primary key default gen_random_uuid(),session uuid not null references pairing_sessions,
 caregiver uuid not null references profiles,expires timestamptz not null,revoked timestamptz,created timestamptz not null default now());
create index caregiver_links on caregiver_permissions(caregiver,expires);
create table consent_records(id uuid primary key default gen_random_uuid(),account uuid not null references profiles,
 permission uuid not null references caregiver_permissions,action text not null check(action in ('grant','withdraw')),created timestamptz default now());
select lockdown();
create function public.pilot_family(op text,payload jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,pilot,pg_temp as $$
declare u uuid:=identity_id(); sid uuid; c uuid; link uuid; v uuid:=(payload->>'id')::uuid;
begin
 if op='shared' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'items',r.items,'expires',least(g.expires,r.expires)))
   from caregiver_permissions g join pairing_sessions s on s.id=g.session join review r on r.id=s.version
   where g.caregiver=u and g.revoked is null and s.revoked is null and r.revoked is null and least(g.expires,r.expires)>now()),'[]');
 end if;
 select id into strict sid from pairing_sessions where account=u and version=v and revoked is null for update;
 if op='grant' then
  select id into strict c from auth.users where lower(email)=lower(trim(payload->>'email')) and id<>u and email_confirmed_at is not null and is_anonymous is false;
  insert into profiles(id) values(c) on conflict do nothing;
  insert into caregiver_permissions(session,caregiver,expires)
   select sid,c,least(now()+interval '24 hours',expires) from medication_plans where version=v and revoked is null and expires>now() returning id into strict link;
  insert into consent_records(account,permission,action) values(u,link,'grant');
 elsif op='withdraw' then
  for link in update caregiver_permissions set revoked=now() where session=sid and revoked is null returning id loop
   insert into consent_records(account,permission,action) values(u,link,'withdraw');
  end loop;
 else raise exception 'Unknown operation'; end if;
 return null;
end $$;
revoke all on function public.pilot_family(text,jsonb) from public,anon;
grant execute on function public.pilot_family(text,jsonb) to authenticated;
commit;
