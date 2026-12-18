begin;
set local search_path=pilot,pg_catalog;
create table patients(id uuid primary key default gen_random_uuid(),branch uuid not null references branches,
 alias text not null check(alias ~ '^TEST-[A-Z0-9]{4,12}$'),unique(branch,alias),unique(branch,id));
create table prescriptions(id uuid primary key default gen_random_uuid(),branch uuid not null,patient uuid not null unique,
 foreign key(branch,patient) references patients(branch,id),unique(branch,id));
create table prescription_versions(id uuid primary key default gen_random_uuid(),branch uuid not null,prescription uuid not null,
 foreign key(branch,prescription) references prescriptions(branch,id),unique(branch,id),
 revision int not null check(revision>0),unique(prescription,revision), entered_by uuid not null references profiles,created timestamptz not null default now());
create table prescription_items(id uuid primary key default gen_random_uuid(),branch uuid not null,version uuid not null,medicine uuid not null,
 foreign key(branch,version) references prescription_versions(branch,id),foreign key(branch,medicine) references medicines(branch,id),
 unique(version,medicine),unique(version,id));
create table medication_schedules(item uuid primary key references prescription_items,
 quantity int not null check(quantity between 1 and 3),slot text not null check(slot in ('morning','afternoon','night')),
 days int not null check(days between 1 and 7), food text not null check(food in ('before food','after food','with food')));
create table medicine_packets(id uuid primary key default gen_random_uuid(),version uuid not null,item uuid not null unique,
 foreign key(version,item) references prescription_items(version,id),
 symbol text not null check(symbol in ('circle','triangle','square','star')),unique(version,symbol));
create table medication_plans(version uuid primary key references prescription_versions,approved_by uuid not null references pharmacists,
 approved_at timestamptz not null default now(),expires timestamptz not null,revoked timestamptz);
select lockdown();

create view review as
 select v.*,p.alias,mp.approved_at,mp.expires,mp.revoked,
 (select jsonb_agg(jsonb_build_object('id',i.id,'label',concat_ws(' ',m.generic,m.brand,m.strength,m.form,m.route),
 'quantity',s.quantity,'slot',s.slot,'days',s.days,'food',s.food,'symbol',k.symbol,'packet',k.id) order by k.symbol)
 from prescription_items i join medicines m on m.id=i.medicine join medication_schedules s on s.item=i.id
 join medicine_packets k on k.item=i.id where i.version=v.id) items
 from prescription_versions v join prescriptions r on r.id=v.prescription join patients p on p.id=r.patient
 left join medication_plans mp on mp.version=v.id
 where not exists(select from prescription_versions newer where newer.prescription=v.prescription and newer.revision>v.revision);

create function public.pilot_care(op text,payload jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,pilot,pg_temp as $$
declare b uuid:=(payload->>'branch')::uuid; u uuid:=staff(b,array['doctor','assistant','pharmacist','organisation_admin','hospital_admin']);
 pid uuid; rx uuid; v uuid:=(payload->>'id')::uuid; entry jsonb; i uuid; latest uuid; n int; strict_days int;
begin
 if op='list' then
  return coalesce((select jsonb_agg(r order by created desc) from review r where branch=b),'[]');
 elsif op='draft' then
  perform staff(b,array['doctor','assistant','pharmacist']);
  if coalesce(jsonb_array_length(payload->'items'),0) not between 1 and 4 then raise exception 'Invalid size'; end if;
  insert into patients(branch,alias) values(b,payload->>'alias') on conflict(branch,alias) do update set alias=excluded.alias returning id into pid;
  insert into prescriptions(branch,patient) values(b,pid) on conflict(patient) do update set patient=excluded.patient returning id into rx;
  select id,revision into latest,n from prescription_versions where prescription=rx order by revision desc limit 1;
  if latest is distinct from v then raise exception 'Check current version'; end if;
  update medication_plans set revoked=now() where version=latest and revoked is null;
  insert into prescription_versions(branch,prescription,revision,entered_by) values(b,rx,coalesce(n,0)+1,u) returning id into v;
  for entry in select value from jsonb_array_elements(payload->'items') loop
   perform 1 from medicines where branch=b and id=(entry->>'medicine')::uuid and verified_at is not null and active
    and lower(form)='tablet' and lower(route)='oral' for share;
   if not found then raise exception 'Unsupported medicine'; end if;
   insert into prescription_items(branch,version,medicine) values(b,v,(entry->>'medicine')::uuid) returning id into i;
   insert into medication_schedules values(i,(entry->>'quantity')::int,entry->>'slot',(entry->>'days')::int,entry->>'food');
   insert into medicine_packets(version,item,symbol) values(v,i,entry->>'symbol');
  end loop;
 elsif op in ('approve','revoke') then
  perform staff(b,array['pharmacist']);
  perform 1 from prescriptions where branch=b and id=(select prescription from prescription_versions where id=v) for update;
  if not found or not exists(select from review where id=v and branch=b) then raise exception 'Stale'; end if;
  if op='revoke' then
   update medication_plans set revoked=now() where version=v and revoked is null;
   if not found then raise exception 'Inactive'; end if;
  else
   for i in select medicine from prescription_items where version=v order by medicine loop
    perform 1 from medicines where id=i and active and verified_at is not null for share;
    if not found then raise exception 'Withdrawn'; end if;
   end loop;
   if jsonb_typeof(payload->'checked') is distinct from 'array' or exists(
    select from prescription_items where version=v and not ((payload->'checked') @> jsonb_build_array(id)))
   then raise exception 'Review all rows'; end if;
   select min(days),max(days) into n,strict_days from medication_schedules s join prescription_items x on x.id=s.item where x.version=v;
   if n is null or n<>strict_days then raise exception 'Unequal durations unsupported'; end if;
   insert into medication_plans(version,approved_by,expires) values(v,u,((now() at time zone 'Asia/Kolkata')::date+n)::timestamp at time zone 'Asia/Kolkata');
  end if;
 else raise exception 'Unknown operation'; end if;
 insert into audit_logs(branch,actor,action,subject) values(b,u,op,v);
 return to_jsonb(v);
end $$;
revoke all on function public.pilot_care(text,jsonb) from public,anon;
grant execute on function public.pilot_care(text,jsonb) to authenticated;
commit;
