-- Hourly automation: recovery emails, 3-days-to-go, come-back offers,
-- 07:00 owner brief and Monday report (each job guards itself).
select cron.unschedule('automation') where exists (select 1 from cron.job where jobname='automation');
select cron.schedule('automation', '5 * * * *', $$SELECT public.call_site_cron('/api/public/cron/automation')$$);
