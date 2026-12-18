begin;
create table public.pilot_changes(
 branch uuid primary key references pilot.branches(id),
 revision uuid not null default gen_random_uuid()
);
alter table public.pilot_changes enable row level security;
revoke all on public.pilot_changes from public,anon,authenticated;
grant select on public.pilot_changes to authenticated;

create function public.pilot_visible(b uuid) returns boolean language sql stable security definer
set search_path=pg_catalog,pilot,pg_temp as $$
 select exists(select from memberships where branch=b and account=identity_id() and not suspended
 and (position<>'pharmacist' or exists(select from pharmacists where account=auth.uid() and checked_until>now())))
$$;
revoke all on function public.pilot_visible(uuid) from public,anon;
grant execute on function public.pilot_visible(uuid) to authenticated;
create policy branch_changes on public.pilot_changes for select to authenticated using(public.pilot_visible(branch));

create function pilot.signal() returns trigger language plpgsql security definer
set search_path=pg_catalog,pilot,pg_temp as $$
declare b uuid;
begin
 if tg_table_name in ('prescription_versions','memberships') then b:=new.branch;
 elsif tg_table_name in ('medication_plans','pairing_sessions') then
  select branch into b from prescription_versions where id=new.version;
 else
  select v.branch into b from pairing_sessions s join prescription_versions v on s.version=v.id where s.id=new.session;
 end if;
 insert into public.pilot_changes(branch) values(b) on conflict(branch) do update set revision=gen_random_uuid();
 return new;
end $$;
create trigger changes after insert or update on pilot.memberships for each row execute function pilot.signal();
create trigger changes after insert on pilot.prescription_versions for each row execute function pilot.signal();
create trigger changes after insert or update on pilot.medication_plans for each row execute function pilot.signal();
create trigger changes after insert or update on pilot.pairing_sessions for each row execute function pilot.signal();
create trigger changes after insert on pilot.adherence_events for each row execute function pilot.signal();
create trigger changes after insert on pilot.verification_attempts for each row execute function pilot.signal();
do $$ begin
 if exists(select from pg_publication where pubname='supabase_realtime') then
  alter publication supabase_realtime add table public.pilot_changes;
 end if;
end $$;
commit;
