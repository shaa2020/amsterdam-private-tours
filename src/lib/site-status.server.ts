import { SITE_URL } from "@/config/site";
/** Website uptime checks. Server-only. */
// Only the main address: www and the old workers.dev address just redirect
// here, and Cloudflare cannot fetch its own zone's www from inside the Worker.
export const MONITORED_URLS = [`${SITE_URL}/`];

type Admin = { from: (t: string) => any };

type Probe = { done: boolean; status_code: number | null; error: string | null; response_ms: number | null };

/**
 * Checks a URL from the database (pg_net), i.e. from outside Cloudflare.
 * A Worker fetching its own custom domain always gets HTTP 522, so the
 * website cannot test itself directly.
 */
async function checkOne(admin: Admin & { rpc: (fn: string, args: Record<string, unknown>) => any }, url: string) {
  const { data: requestId, error } = await admin.rpc("start_site_probe", { p_url: url });
  if (error || requestId == null) {
    return { url, ok: false, status_code: null, response_ms: null, error: "Could not start check" };
  }
  for (let i = 0; i < 12; i++) {
    await new Promise((ok) => setTimeout(ok, 1000));
    const { data } = await admin.rpc("site_probe_result", { p_request_id: requestId });
    const r = (Array.isArray(data) ? data[0] : data) as Probe | undefined;
    if (r?.done) {
      const ok = r.status_code != null && r.status_code < 400;
      return { url, ok, status_code: r.status_code, response_ms: r.response_ms, error: ok ? null : r.error || "Request failed" };
    }
  }
  return { url, ok: false, status_code: null, response_ms: null, error: "Timed out" };
}

/** Runs all checks, stores them, and pushes an alert when a site changes between up and down. */
export async function runSiteChecks(admin: Admin & { rpc: (fn: string, args: Record<string, unknown>) => any }) {
  const results = [];
  for (const url of MONITORED_URLS) {
    let r = await checkOne(admin, url);
    // One quick retry so a single blip doesn't wake you up.
    if (!r.ok) {
      await new Promise((ok) => setTimeout(ok, 3000));
      r = await checkOne(admin, url);
    }
    const { data: prev } = await admin
      .from("site_status_checks")
      .select("ok")
      .eq("url", url)
      .order("checked_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    await admin.from("site_status_checks").insert(r);
    const changed = prev ? prev.ok !== r.ok : !r.ok;
    if (changed) {
      const { sendAdminPush } = await import("./push.server");
      const host = new URL(url).host;
      await sendAdminPush(admin, r.ok
        ? { title: "Website back online", body: `${host} is working again.`, url: "/admin", tag: `site-status-${host}` }
        : { title: "Website is DOWN", body: `${host} is not responding (${r.error}).`, url: "/admin", tag: `site-status-${host}` });
    }
    results.push(r);
  }
  // Keep the log small: drop checks older than 30 days.
  await admin.from("site_status_checks").delete().lt("checked_at", new Date(Date.now() - 30 * 864e5).toISOString());
  return results;
}
