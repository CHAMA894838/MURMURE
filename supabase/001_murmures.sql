-- Exécuter dans le SQL Editor du projet Supabase dédié à MURMURES.
-- Les visiteurs ne disposent d'aucune clé Supabase ; seul le serveur les utilise.
begin;
create table if not exists public.murmures (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(btrim(body)) between 1 and 600),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now()+interval '72 hours'),
  hidden boolean not null default false
);
create index if not exists murmures_wall on public.murmures(created_at desc,id desc) where not hidden;
create index if not exists murmures_expiry on public.murmures(expires_at);
create table if not exists public.murmures_rate (
  visitor_hash text not null,
  action text not null check(action in ('write','report')),
  bucket timestamptz not null,
  attempts integer not null default 1,
  primary key(visitor_hash,action,bucket)
);
create index if not exists murmures_rate_expiry on public.murmures_rate(bucket);
create table if not exists public.murmures_reports (
  murmure_id uuid not null references public.murmures(id) on delete cascade,
  visitor_hash text not null,
  created_at timestamptz not null default now(),
  primary key(murmure_id,visitor_hash)
);
alter table public.murmures enable row level security;
alter table public.murmures_rate enable row level security;
alter table public.murmures_reports enable row level security;
revoke all on public.murmures,public.murmures_rate,public.murmures_reports from public,anon,authenticated;
grant select,insert,update,delete on public.murmures,public.murmures_rate,public.murmures_reports to service_role;

create or replace function public.murmures_page(p_before timestamptz,p_before_id uuid,p_limit int)
returns table(id uuid,body text,created_at timestamptz,expires_at timestamptz)
language sql stable security invoker set search_path='' as $$
 select m.id,m.body,m.created_at,m.expires_at from public.murmures m
 where not m.hidden and m.expires_at>now() and
 (p_before is null or (m.created_at,m.id)<(p_before,p_before_id))
 order by m.created_at desc,m.id desc limit least(greatest(p_limit,1),101);
$$;
create or replace function public.murmures_random(p_exclude uuid)
returns table(id uuid,body text,created_at timestamptz,expires_at timestamptz)
language sql volatile security invoker set search_path='' as $$
 select m.id,m.body,m.created_at,m.expires_at from public.murmures m
 where not m.hidden and m.expires_at>now()
 order by (m.id is not distinct from p_exclude),random() limit 1;
$$;
create or replace function public.murmures_insert(p_body text)
returns uuid language sql volatile security invoker set search_path='' as $$
 insert into public.murmures(body) values(btrim(p_body)) returning id;
$$;
create or replace function public.murmures_allow(p_hash text,p_action text)
returns boolean language plpgsql volatile security invoker set search_path='' as $$
declare n int; maximum int;
begin
 if p_hash is null or p_hash !~ '^[a-f0-9]{64}$' or p_action is null or p_action not in ('write','report') then return false; end if;
 maximum:=case when p_action='write' then 5 else 8 end;
 insert into public.murmures_rate(visitor_hash,action,bucket) values(p_hash,p_action,date_trunc('hour',now()))
 on conflict(visitor_hash,action,bucket) do update set attempts=least(public.murmures_rate.attempts+1,100000)
 returning attempts into n;
 return n<=maximum;
end;
$$;
create or replace function public.murmures_report(p_id uuid,p_hash text)
returns boolean language plpgsql volatile security invoker set search_path='' as $$
begin
 if p_hash is null or p_hash !~ '^[a-f0-9]{64}$' then return false; end if;
 perform 1 from public.murmures where id=p_id and expires_at>now() for update;
 if not found then return false; end if;
 insert into public.murmures_reports(murmure_id,visitor_hash) values(p_id,p_hash) on conflict do nothing;
 if (select count(*) from public.murmures_reports where murmure_id=p_id)>=3 then
   update public.murmures set hidden=true where id=p_id;
 end if;
 return true;
end;
$$;
revoke all on function public.murmures_page(timestamptz,uuid,int), public.murmures_random(uuid), public.murmures_insert(text), public.murmures_allow(text,text),public.murmures_report(uuid,text) from public,anon,authenticated;
grant execute on function public.murmures_page(timestamptz,uuid,int),public.murmures_random(uuid),public.murmures_insert(text),public.murmures_allow(text,text),public.murmures_report(uuid,text) to service_role;
commit;
