begin;
set local search_path=pilot,pg_catalog;
create table qr_tokens(hash bytea primary key,version uuid not null references medication_plans,expires timestamptz not null,used timestamptz);
create index tokens_plan on qr_tokens(version);
create table pairing_sessions(id uuid primary key default gen_random_uuid(),version uuid not null references medication_plans,
 account uuid not null references profiles,created timestamptz not null default now(),revoked timestamptz);
create unique index current_device on pairing_sessions(version) where revoked is null;
create index account_pairs on pairing_sessions(account);
create table adherence_events(id uuid primary key,session uuid not null references pairing_sessions,
 kind text not null check(kind in ('view','scan','help','self_report','play')),item uuid references prescription_items,created timestamptz default now());
create table verification_sessions(id uuid primary key references pairing_sessions,completed timestamptz,intervention timestamptz);
create table verification_attempts(id uuid primary key,session uuid not null references verification_sessions,
 item uuid not null references prescription_items,category text not null check(category in ('symbol','quantity','slot','food')),
 response text not null check(length(response) between 1 and 30),attempt int not null,correct boolean not null,
 created timestamptz not null default now(),unique(session,item,category,attempt));
select lockdown();
create function public.pilot_access(op text,payload jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,pilot,pg_temp as $$
declare u uuid:=identity_id(); b uuid:=(payload->>'branch')::uuid; v uuid:=(payload->>'id')::uuid;
 ticket text:=payload->>'ticket'; sid uuid; p review; i uuid:=(payload->>'item')::uuid;
 question text:=payload->>'category'; answer text:=payload->>'response'; entry jsonb; ok boolean; tries int; event uuid:=(payload->>'event')::uuid;
begin
 if op='redeem' then
  select version into v from qr_tokens where hash=sha256(convert_to(ticket,'UTF8'));
 end if;
 perform 1 from medication_plans where version=v and revoked is null and expires>now() for update;
 if not found then raise exception 'Inactive'; end if;
 select * into strict p from review where id=v;
 if op in ('issue','disconnect','report','explain') then
  perform staff(b,array['pharmacist']);
  if p.branch is distinct from b then raise exception 'Access denied'; end if;
  select id into sid from pairing_sessions where version=v and revoked is null;
  if op='report' then
   return jsonb_build_object('paired',sid is not null,'completed',(select completed from verification_sessions where id=sid),
    'attempts',(select count(*) from verification_attempts where session=sid),
    'retries',(select count(*) from verification_attempts where session=sid and not correct),
    'events',(select jsonb_object_agg(kind,total) from (select kind,count(*) total from adherence_events where session=sid group by kind) totals));
  end if;
  insert into audit_logs(branch,actor,action,subject) values(b,u,op,v);
  if op='explain' then
   update verification_sessions set intervention=now() where id=sid;
   if not found then raise exception 'No session'; end if;
   return null;
  end if;
  update qr_tokens set used=now() where version=v and used is null;
  update pairing_sessions set revoked=now() where id=sid;
  if op='disconnect' then return null; end if;
  ticket:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
  insert into qr_tokens values(sha256(convert_to(ticket,'UTF8')),v,now()+interval '10 minutes',null);
  return to_jsonb(ticket);
 elsif op='redeem' then
  update qr_tokens set used=now() where hash=sha256(convert_to(ticket,'UTF8')) and used is null and expires>now();
  if not found then raise exception 'Invalid ticket'; end if;
  insert into profiles(id) values(u) on conflict do nothing;
  insert into pairing_sessions(version,account) values(v,u) returning id into sid;
  insert into verification_sessions(id) values(sid);
  insert into audit_logs(branch,actor,action,subject) values(p.branch,u,op,v);
  return to_jsonb(v);
 end if;
 select id into strict sid from pairing_sessions where version=v and account=u and revoked is null;
 if op='read' then return jsonb_build_object('id',v,'items',p.items,'expires',p.expires); end if;
 select value into entry from jsonb_array_elements(p.items) where value->>'id'=i::text;
 if op='answer' then
  if entry is null then raise exception 'Unknown item'; end if;
  select correct into ok from verification_attempts where id=event and session=sid;
  if found then return to_jsonb(ok); end if;
  ok:=(entry->>question)=answer;
  select count(*)+1 into tries from verification_attempts where session=sid and item=i and category=question;
  insert into verification_attempts(id,session,item,category,response,attempt,correct) values(event,sid,i,question,answer,tries,ok);
  update verification_sessions set completed=case when
   (select count(*) from (select distinct on (item,category) correct from verification_attempts where session=sid order by item,category,attempt desc) last_answers where correct)
   =jsonb_array_length(p.items)*4 then now() end where id=sid;
  return to_jsonb(ok);
 elsif op in ('view','self_report','help','scan','play') then
  if (i is not null or op in ('self_report','scan','play')) and entry is null then raise exception 'Unknown item'; end if;
  if op='scan' and payload->>'packet' is distinct from entry->>'packet' then raise exception 'Wrong packet'; end if;
  insert into adherence_events(id,session,kind,item) values(event,sid,op,i) on conflict do nothing;
  return null;
 end if;
 raise exception 'Unknown operation';
end $$;
revoke all on function public.pilot_access(text,jsonb) from public,anon;
grant execute on function public.pilot_access(text,jsonb) to authenticated;
commit;
