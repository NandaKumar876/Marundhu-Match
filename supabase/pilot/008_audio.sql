begin;
set local search_path=pilot,pg_catalog;
create table voice_instructions(
 id uuid primary key default gen_random_uuid(),version uuid not null references medication_plans,item uuid not null,
 foreign key(version,item) references prescription_items(version,id),
 language text not null check(language in ('ta','en')), clip bytea not null check(octet_length(clip) between 100 and 150000),
 approved_by uuid not null references pharmacists,created timestamptz default now(),unique(item,language)
);
select lockdown();
create function public.pilot_audio(op text,payload jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,pilot,pg_temp as $$
declare u uuid:=identity_id(); b uuid:=(payload->>'branch')::uuid; v uuid:=(payload->>'id')::uuid;
 i uuid:=(payload->>'item')::uuid; lang text:=payload->>'language'; audio bytea; sid uuid;
begin
 perform 1 from medication_plans where version=v and expires>now() and revoked is null for share;
 if not found then raise exception 'Inactive'; end if;
 if op='approve' then
  perform staff(b,array['pharmacist']);
  if not exists(select from prescription_items where id=i and branch=b and version=v) or payload->'reviewed' is distinct from 'true'::jsonb then raise exception 'Review required'; end if;
  audio:=decode(payload->>'clip','base64');
  if substring(audio from 1 for 3)<>decode('494433','hex') and substring(audio from 1 for 2) not in (decode('fffb','hex'),decode('fff3','hex'),decode('fff2','hex'))
   then raise exception 'Expected MP3'; end if;
  insert into voice_instructions(version,item,language,clip,approved_by) values(v,i,lang,audio,u);
  insert into audit_logs(branch,actor,action,subject) values(b,u,'audio_approved',i);
  return null;
 elsif op='listen' then
  select id into strict sid from pairing_sessions where account=u and version=v and revoked is null for share;
  select clip into strict audio from voice_instructions where item=i and version=v and language=lang;
  return to_jsonb(replace(encode(audio,'base64'),chr(10),''));
 end if;
 raise exception 'Invalid operation';
end $$;
revoke all on function public.pilot_audio(text,jsonb) from public,anon;
grant execute on function public.pilot_audio(text,jsonb) to authenticated;
commit;
