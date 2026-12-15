-- Apply after the original schema. No data is dropped.
alter table public.plans add column if not exists snapshot jsonb;
alter table public.sessions add column if not exists revision integer not null default 0;
alter table public.events add column if not exists revision integer not null default 0;
alter table public.events drop constraint if exists events_event_type_check;
alter table public.events add constraint events_event_type_check check(event_type in ('answer','scan','help','complete','start','offline_ready'));
create or replace function public.owns_plan(pid uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from plans where id=pid and owner_id=auth.uid()) $$;
create or replace function public.can_read_plan(pid uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from plans p where p.id=pid and (p.owner_id=auth.uid() or (p.status='active' and p.valid_until>now() and exists(select 1 from sessions s where s.plan_id=p.id and s.patient_user_id=auth.uid())))) $$;
drop policy if exists owner_plans on public.plans;
create policy owner_plans on public.plans for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists patient_plans on public.plans;
create policy patient_plans on public.plans for select to authenticated using(public.can_read_plan(id));
drop policy if exists owner_sessions on public.sessions;
create policy owner_sessions on public.sessions for all to authenticated using(public.owns_plan(plan_id)) with check(public.owns_plan(plan_id));
drop policy if exists patient_packs on public.packs;
create policy patient_packs on public.packs for select to authenticated using(public.can_read_plan(plan_id));
drop policy if exists insert_events on public.events;
create policy insert_events on public.events for insert to authenticated with check(exists(select 1 from public.sessions s where s.id=session_id and s.revision=events.revision and (s.patient_user_id=auth.uid() or public.owns_plan(s.plan_id)) and public.can_read_plan(s.plan_id)));
create or replace function public.redeem_pairing(token_hash text) returns uuid language plpgsql security definer set search_path=public as $$
declare sid uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 update sessions s set patient_user_id=auth.uid(),pairing_token_hash=null,pairing_expires_at=null where s.pairing_token_hash=token_hash and s.patient_user_id is null and s.pairing_expires_at>now() and exists(select 1 from plans p where p.id=s.plan_id and p.status='active' and p.valid_until>now()) returning s.id into sid;
 if sid is null then raise exception 'Pairing expired, invalid or already used'; end if;
 return sid;
end $$;
create or replace function public.reset_rehearsal(sid uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 if not exists(select 1 from sessions s where s.id=sid and public.owns_plan(s.plan_id)) then raise exception 'Not authorized'; end if;
 update sessions set revision=revision+1,completed_at=null,assistance_required=false where id=sid;
 delete from events where session_id=sid;
end $$;
revoke all on function public.redeem_pairing(text),public.reset_rehearsal(uuid),public.owns_plan(uuid),public.can_read_plan(uuid) from public;
grant execute on function public.redeem_pairing(text),public.reset_rehearsal(uuid),public.owns_plan(uuid),public.can_read_plan(uuid) to authenticated;
insert into storage.buckets(id,name,public) values('demo-audio','demo-audio',false) on conflict(id) do nothing;
create policy demo_audio_read on storage.objects for select to authenticated using(bucket_id='demo-audio' and public.can_read_plan(((storage.foldername(name))[1])::uuid));
create policy demo_audio_insert on storage.objects for insert to authenticated with check(bucket_id='demo-audio' and public.owns_plan(((storage.foldername(name))[1])::uuid));
create policy demo_audio_update on storage.objects for update to authenticated using(bucket_id='demo-audio' and public.owns_plan(((storage.foldername(name))[1])::uuid)) with check(bucket_id='demo-audio' and public.owns_plan(((storage.foldername(name))[1])::uuid));

create or replace function public.create_demo_plan(doc jsonb, sid uuid, token_hash text) returns void language plpgsql security definer set search_path=public as $$
declare item jsonb; pid uuid;
begin
 if auth.uid() is null or jsonb_array_length(doc->'packs') not between 1 and 2 or (doc->>'expires')::numeric <= extract(epoch from now())*1000 then raise exception 'Invalid approved plan'; end if;
 pid=(doc->>'id')::uuid;
 insert into plans(id,owner_id,status,valid_until,snapshot) values(pid,auth.uid(),'active',to_timestamp((doc->>'expires')::numeric/1000),doc);
 for item in select * from jsonb_array_elements(doc->'packs') loop
 if item->>'reviewed' is distinct from 'true' then raise exception 'Review required'; end if;
 insert into packs(id,qr_token,plan_id,fictional_name,shape,color,quantity,time_slot,duration_days) values((item->>'id')::uuid,(item->>'id')::uuid,pid,item->>'name',item->>'shape',case when item->>'shape'='circle' then 'orange' else 'blue' end,(item->>'quantity')::integer,item->>'time',(item->>'days')::integer);
 end loop;
 insert into sessions(id,plan_id,pairing_token_hash,pairing_expires_at) values(sid,pid,token_hash,now()+interval '10 minutes');
end $$;
revoke all on function public.create_demo_plan(jsonb,uuid,text) from public;
grant execute on function public.create_demo_plan(jsonb,uuid,text) to authenticated;
create or replace function public.stamp_demo_event() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.event_type='start' then update sessions set started_at=new.created_at where id=new.session_id; end if;
 if new.event_type='complete' then update sessions set completed_at=new.created_at where id=new.session_id; end if;
 if new.event_type='help' then update sessions set assistance_required=true where id=new.session_id; end if;
 return new;
end $$;
create trigger stamp_demo_event after insert on public.events for each row execute function public.stamp_demo_event();
