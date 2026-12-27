-- Migration additive : les murmures V1 restent lisibles et leur ton demeure NULL.
-- La tonalité lexicale interne disparaît avec chaque murmure (72 h).
begin;
alter table public.murmures add column if not exists weather_tone text
  check (weather_tone in ('eclaircie','brume','pluie','souffle','accalmie'));

create or replace function public.murmures_insert_v2(p_body text,p_tone text)
returns uuid language sql volatile security invoker set search_path='' as $$
 insert into public.murmures(body,weather_tone) values(btrim(p_body),p_tone) returning id;
$$;

-- Aucun texte ni compte numérique ne sort de la fonction publique de météo.
-- Au moins 5 textes distincts ayant une tonalité identifiable ; les doublons ne pèsent qu'une fois.
create or replace function public.murmures_weather()
returns text language sql stable security invoker set search_path='' as $$
 with distinct_words as (
   select distinct lower(btrim(m.body)) as body_key,m.weather_tone as tone
   from public.murmures m where not m.hidden and m.expires_at>now() and m.weather_tone is not null
 ), frequencies as (
   select tone,count(*) as n from distinct_words group by tone
 ), winner as (
   select tone,n from frequencies order by n desc,tone limit 1
 ), totals as (select coalesce(sum(n),0) as n from frequencies)
 select case when totals.n<5 then 'attente'
   when coalesce(winner.n,0)*2<=totals.n then 'changeant'
   else winner.tone end from totals left join winner on true;
$$;
revoke all on function public.murmures_insert_v2(text,text),public.murmures_weather() from public,anon,authenticated;
grant execute on function public.murmures_insert_v2(text,text),public.murmures_weather() to service_role;
commit;
