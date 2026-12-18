begin;
set local search_path=pilot,pg_catalog;
create table medicine_sources(
 id uuid primary key default gen_random_uuid(), branch uuid not null references branches,
 reference text not null check(length(trim(reference)) between 1 and 300),
 version text not null check(length(trim(version)) between 1 and 60), unique(branch,id),unique(branch,reference,version)
);
create table catalogue_imports(
 id uuid primary key default gen_random_uuid(), branch uuid not null, source uuid not null,
 foreign key(branch,source) references medicine_sources(branch,id), unique(branch,id),
 imported_by uuid not null references profiles, created timestamptz default now(), withdrawn timestamptz
);
create table medicines(
 id uuid primary key default gen_random_uuid(), branch uuid not null, batch uuid not null,
 foreign key(branch,batch) references catalogue_imports(branch,id), unique(branch,id),
 code text not null check(length(trim(code)) between 1 and 60),
 generic text not null check(length(trim(generic)) between 1 and 120),
 brand text, manufacturer text, strength text not null check(length(trim(strength)) between 1 and 80),
 form text not null check(length(trim(form)) between 1 and 80), route text not null check(length(trim(route)) between 1 and 80),
 pack_size text, barcode text, image_reference text, mrp numeric(10,2) check(mrp>=0 and mrp<10000000),
 verified_by uuid references pharmacists, verified_at timestamptz, active boolean not null default true
);
create unique index medicine_code on medicines(branch,lower(code)) where active;
create unique index medicine_barcode on medicines(branch,barcode) where active;
create table medicine_ingredients(medicine uuid references medicines, ingredient text check(length(trim(ingredient)) between 1 and 120),primary key(medicine,ingredient));
select lockdown();

create function public.pilot_catalogue(op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pilot,pg_temp as $$
declare
 b uuid:=(payload->>'branch')::uuid;
 u uuid:=staff(b,array['pharmacist','assistant','organisation_admin','hospital_admin','doctor']);
 sid uuid; target uuid:=(payload->>'id')::uuid; row_data jsonb; med uuid;
begin
 if op='import' then
  perform staff(b,array['pharmacist','assistant','organisation_admin']);
  if coalesce(jsonb_array_length(payload->'rows'),0) not between 1 and 500 then raise exception 'Invalid batch'; end if;
  insert into medicine_sources(branch,reference,version) values(b,payload->>'source',payload->>'version')
   on conflict(branch,reference,version) do update set version=excluded.version returning id into sid;
  insert into catalogue_imports(branch,source,imported_by) values(b,sid,u) returning id into target;
  for row_data in select value from jsonb_array_elements(payload->'rows') loop
   insert into medicines(branch,batch,code,generic,brand,manufacturer,strength,form,route,pack_size,barcode,image_reference,mrp)
    values(b,target,trim(row_data->>'code'),trim(row_data->>'generic'),row_data->>'brand',row_data->>'manufacturer',
    row_data->>'strength',row_data->>'form',row_data->>'route',row_data->>'pack_size',nullif(trim(row_data->>'barcode'),''),
    row_data->>'image_reference',nullif(row_data->>'mrp','')::numeric) returning id into med;
   insert into medicine_ingredients select med,trim(x) from unnest(string_to_array(row_data->>'ingredients','|')) x;
  end loop;
 elsif op='verify' then
  perform staff(b,array['pharmacist']);
  update medicines set verified_by=u,verified_at=now() where branch=b and id=target and active and verified_at is null;
  if not found then raise exception 'Unavailable'; end if;
 elsif op='rollback' then
  perform staff(b,array['organisation_admin','pharmacist']);
  update catalogue_imports set withdrawn=now() where branch=b and id=target and withdrawn is null;
  if not found then raise exception 'Invalid import'; end if;
  update medicines set active=false where branch=b and batch=target;
 elsif op='history' then
  return coalesce((select jsonb_agg(to_jsonb(i)||jsonb_build_object('reference',s.reference,'version',s.version) order by created desc)
   from catalogue_imports i join medicine_sources s on s.id=i.source where i.branch=b),'[]');
 elsif op='search' then
  return coalesce((select jsonb_agg(t) from (select m.*,array(select ingredient from medicine_ingredients where medicine=m.id) ingredients
   from medicines m where branch=b and active and (barcode=payload->>'query' or
   concat_ws(' ',code,generic,brand) ilike '%'||coalesce(payload->>'query','')||'%')
   order by generic,code limit 500) t),'[]');
 else raise exception 'Unknown operation'; end if;
 insert into audit_logs(branch,actor,action,subject) values(b,u,op,target);
 return to_jsonb(target);
end $$;
revoke all on function public.pilot_catalogue(text,jsonb) from public,anon;
grant execute on function public.pilot_catalogue(text,jsonb) to authenticated;
commit;
