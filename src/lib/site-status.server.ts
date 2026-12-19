import { SITE_URL } from "@/config/site";
/** Website uptime checks. Server-only. */
// Only the main address: www and the old workers.dev address just redirect
// here, and Cloudflare cannot fetch its own zone's www from inside the Worker.
export const MONITORED_URLS = [`${SITE_URL}/`];

type Admin = { from: (t: string) => any };

type Rpc = { rpc: (fn: string, args: Record<string, unknown>) => any };
type Probe = { done: boolean; status_code: number | null; error: string | null };
type Result = { url: string; ok: boolean; status_code: number | null; response_ms: number | null; error: string | null };

/*
 * The site is checked from the database (pg_net), i.e. from outside
 * Cloudflare: a Worker fetching its own custom domain always gets HTTP 522.
 * pg_net answers after roughly 10-15 seconds, so the scheduled run records the
 * previous probe and starts the next one; "Check now" waits for a fresh one.
 */
const toResult = (url: string, r: { status_code: number | null; error: string | null }): Result => {
  const ok = r.status_code != null && r.status_code < 400;
  return { url, ok, status_code: r.status_code, response_ms: null, error: ok ? null : r.error || "No response" };
};

async function freshCheck(admin: Rpc, url: string): Promise<Result | null> {
  const { data: requestId, error } = await admin.rpc("start_site_probe", { p_url: url });
  if (error || requestId == null) return null;
  for (let i = 0; i < 30; i++) {
    await new Promise((ok) => setTimeout(ok, 1000));
    const { data } = await admin.rpc("site_probe_result", { p_request_id: requestId });
    const r = (Array.isArray(data) ? data[0] : data) as Probe | undefined;
    if (r?.done) return toResult(url, r);
  }
  return null;
}

async function previousCheck(admin: Rpc, url: string): Promise<Result | null> {
  const { data } = await admin.rpc("site_latest_probe", { p_url: url });
  const r = (Array.isArray(data) ? data[0] : data) as { status_code: number | null; error: string | null } | undefined;
  await admin.rpc("start_site_probe", { p_url: url });
  return r ? toResult(url, r) : null;
}

/** Runs all checks, stores them, and pushes an alert when a site changes between up and down. */
export async function runSiteChecks(admin: Admin & Rpc, opts: { fresh?: boolean } = {}) {
  const results = [];
  for (const url of MONITORED_URLS) {
    const r = opts.fresh ? await freshCheck(admin, url) : await previousCheck(admin, url);
    if (!r) continue;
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
