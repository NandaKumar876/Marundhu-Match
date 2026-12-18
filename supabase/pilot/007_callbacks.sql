begin;
create function public.pilot_callback(op text,payload jsonb) returns void language plpgsql security definer
set search_path=pg_catalog,pilot,pg_temp as $$
declare sub text:=payload->>'subscription'; stamp bigint:=(payload->>'stamp')::bigint;
begin
 if op='bind' then
  update subscriptions set external_id=sub,tier=payload->>'tier',status='created'
   where branch=(payload->>'branch')::uuid and external_id is null;
  if not found then raise exception 'Already linked'; end if;
 elsif op='event' then
  insert into billing_events(id) values(payload->>'event') on conflict do nothing;
  if not found then return; end if;
  perform 1 from subscriptions where external_id=sub for update;
  if not found then raise exception 'Unknown subscription'; end if;
  update subscriptions set status=payload->>'status',changed=stamp where external_id=sub and changed<=stamp;
  if payload->>'payment' is not null then
   insert into payments(id,subscription,amount) values(payload->>'payment',sub,(payload->>'amount')::bigint) on conflict do nothing;
  end if;
 else raise exception 'Unknown callback'; end if;
end $$;
revoke all on function public.pilot_callback(text,jsonb) from public,anon,authenticated;
grant execute on function public.pilot_callback(text,jsonb) to service_role;
commit;
