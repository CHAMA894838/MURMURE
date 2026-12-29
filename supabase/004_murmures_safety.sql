begin;
-- Interruption des nouveaux dépôts, sans empêcher les lectures ni les signalements.
create table if not exists public.murmures_settings (
  id boolean primary key default true check(id),
  accepting boolean not null default true
);
insert into public.murmures_settings(id,accepting) values(true,true) on conflict(id) do nothing;
alter table public.murmures_settings enable row level security;
revoke all on public.murmures_settings from public,anon,authenticated,service_role;
grant select on public.murmures_settings to service_role;
create or replace function public.murmures_accepting()
returns boolean language sql stable security invoker set search_path='' as $$
  select coalesce((select accepting from public.murmures_settings where id=true),false);
$$;
revoke all on function public.murmures_accepting() from public,anon,authenticated;
grant execute on function public.murmures_accepting() to service_role;
-- Recontrôle au moment même de l'insertion, y compris via une ancienne API.
create or replace function public.murmures_require_accepting()
returns trigger language plpgsql volatile security invoker set search_path='' as $$
begin
  if not public.murmures_accepting() then
    raise exception 'murmures_paused';
  end if;
  return new;
end;
$$;
revoke all on function public.murmures_require_accepting() from public,anon,authenticated;
grant execute on function public.murmures_require_accepting() to service_role;
drop trigger if exists murmures_before_insert on public.murmures;
create trigger murmures_before_insert before insert on public.murmures
for each row execute function public.murmures_require_accepting();
-- File de revue privée : ne contient ni adresse IP ni empreinte de visiteur.
create or replace view public.murmures_moderation_queue
with (security_invoker=true) as
select m.id,m.body,m.hidden,m.expires_at,count(*)::integer as reports,
       min(r.created_at) as first_report_at
from public.murmures m join public.murmures_reports r on r.murmure_id=m.id
where m.expires_at>now()
group by m.id,m.body,m.hidden,m.expires_at;
revoke all on public.murmures_moderation_queue from public,anon,authenticated,service_role;
grant select on public.murmures_moderation_queue to service_role;
commit;
