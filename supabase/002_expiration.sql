-- Activer Supabase Cron (pg_cron) dans le projet dédié si nécessaire.
create extension if not exists pg_cron;
-- Un murmure cesse d'être visible dès son expiration (requêtes filtrées).
-- Purge physique des lignes et de leurs signalements toutes les minutes.
select cron.schedule('murmures-purge-v1','* * * * *',$$
 delete from public.murmures where expires_at<=now();
 delete from public.murmures_rate where bucket<=now()-interval '24 hours';
$$);
