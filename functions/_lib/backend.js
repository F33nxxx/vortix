// Forwards back-end requests to the deployment that holds the original back end.
//
// The waitlist, member login, member area (/app/...) and $MISHKIT voucher endpoints were written
// for the JACK OF ALL TRADES site and deployed to Pages project "vor7ix-site" on 2026-10-30
// (deployment 6d817d22). Their source is not in any repository, so this deployment keeps
// them running by forwarding to that deployment's permanent address, which still has the
// project's KV namespaces (USERS, VOUCHERS, WAITLIST) and secrets. Do not delete deployment
// 6d817d22 in the Cloudflare dashboard while this forwarder is in use.
export const BACKEND = "https://6d817d22.vor7ix-site.pages.dev";

export async function forward(request) {
  const url = new URL(request.url);
  const target = new URL(url.pathname + url.search, BACKEND);
  const headers = new Headers(request.headers);
  headers.set("X-Forwarded-Host", url.host);
  const init = { method: request.method, headers, redirect: "manual" };
  if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;
  const res = await fetch(target, init);
  const out = new Headers(res.headers);
  const loc = out.get("location");
  if (loc && loc.startsWith(BACKEND)) out.set("location", url.origin + loc.slice(BACKEND.length));
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
}
