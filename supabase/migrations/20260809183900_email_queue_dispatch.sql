-- Email queue dispatch for self-hosted installs (Cloudflare + own Supabase).
--
-- On Lovable these two routines were provisioned outside the migration
-- history. Here they are plain SQL: every 30 seconds pg_cron calls
-- email_queue_dispatch(), which pings the site's email worker
-- (/lovable/email/queue/process) only when a queue has mail waiting and no
-- rate-limit cooldown is active.
--
-- The worker URL and shared secret live in Vault:
--   select vault.create_secret('https://<your site>', 'site_url');
--   select vault.create_secret('<same value as CRON_SECRET>', 'cron_secret');
-- Until both exist, dispatch does nothing.

CREATE OR REPLACE FUNCTION public.email_queue_dispatch()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pgmq, extensions
AS $$
DECLARE
  v_url text;
  v_secret text;
  v_cooldown timestamptz;
  v_waiting boolean := false;
  q text;
BEGIN
  SELECT decrypted_secret INTO v_url FROM vault.decrypted_secrets WHERE name = 'site_url';
  SELECT decrypted_secret INTO v_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret';
  IF v_url IS NULL OR v_secret IS NULL THEN
    RETURN;
  END IF;

  IF to_regclass('public.email_send_state') IS NOT NULL THEN
    EXECUTE 'SELECT retry_after_until FROM public.email_send_state LIMIT 1' INTO v_cooldown;
    IF v_cooldown IS NOT NULL AND v_cooldown > now() THEN
      RETURN;
    END IF;
  END IF;

  FOREACH q IN ARRAY ARRAY['auth_emails', 'transactional_emails'] LOOP
    IF to_regclass(format('pgmq.%I', 'q_' || q)) IS NOT NULL THEN
      EXECUTE format('SELECT EXISTS (SELECT 1 FROM pgmq.%I WHERE vt <= now())', 'q_' || q) INTO v_waiting;
      EXIT WHEN v_waiting;
    END IF;
  END LOOP;
  IF NOT v_waiting THEN
    RETURN;
  END IF;

  PERFORM net.http_post(
    url := rtrim(v_url, '/') || '/lovable/email/queue/process',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
END;
$$;

-- Kept for compatibility with code that wakes the queue right after enqueueing.
CREATE OR REPLACE FUNCTION public.email_queue_wake()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$ SELECT public.email_queue_dispatch(); $$;
