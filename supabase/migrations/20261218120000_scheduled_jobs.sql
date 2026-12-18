-- Scheduled jobs for self-hosted installs. Nothing here holds a secret or a
-- URL: both are read from Vault when a job runs, so the jobs stay idle until
--   select vault.create_secret('https://<your site>', 'site_url');
--   select vault.create_secret('<same value as CRON_SECRET>', 'cron_secret');
-- have been run once (see AMSTERDAM-SETUP.md).

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net SCHEMA extensions;

-- POSTs to one of the site's /api/public/cron/* routes with the cron secret.
CREATE OR REPLACE FUNCTION public.call_site_cron(p_path text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_url text;
  v_secret text;
BEGIN
  SELECT decrypted_secret INTO v_url FROM vault.decrypted_secrets WHERE name = 'site_url';
  SELECT decrypted_secret INTO v_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret';
  IF v_url IS NULL OR v_secret IS NULL THEN
    RETURN;
  END IF;
  PERFORM net.http_post(
    url := rtrim(v_url, '/') || p_path,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
END;
$$;
REVOKE ALL ON FUNCTION public.call_site_cron(text) FROM PUBLIC, anon, authenticated;

-- Replace any job of the same name, so this can run more than once.
DO $$
DECLARE j text;
BEGIN
  FOREACH j IN ARRAY ARRAY['process-email-queue', 'booking-emails', 'site-status'] LOOP
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = j) THEN
      PERFORM cron.unschedule(j);
    END IF;
  END LOOP;
END $$;

-- Sends queued e-mails (only calls the site when something is waiting).
SELECT cron.schedule('process-email-queue', '30 seconds', 'SELECT public.email_queue_dispatch()');
-- Reminders and review requests, daily at 09:00 UTC.
SELECT cron.schedule('booking-emails', '0 9 * * *', $$SELECT public.call_site_cron('/api/public/cron/booking-emails')$$);
-- Website status check, every 15 minutes (the free plans allow this comfortably).
SELECT cron.schedule('site-status', '*/15 * * * *', $$SELECT public.call_site_cron('/api/public/cron/site-status')$$);
