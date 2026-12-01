// Cloudflare Pages Function: forwards every /api/* request to the Sura API Worker, so the
// website and API share one address and the sign-in cookie stays first-party.
//
// Set ONE of these in Pages → Settings → Bindings / Variables:
//   API         a Service binding to the "sura-backend" Worker (best: private, no extra hop)
//   API_ORIGIN  the Worker's public address, e.g. https://sura-backend.<you>.workers.dev

interface Env {
  API?: { fetch: (request: Request) => Promise<Response> }
  API_ORIGIN?: string
}

export const onRequest = async ({ request, env }: { request: Request; env: Env }) => {
  if (env.API) return env.API.fetch(request)
  if (!env.API_ORIGIN) {
    return new Response(
      JSON.stringify({
        error: 'The API isn’t connected yet. Add API or API_ORIGIN in the Pages settings.',
      }),
      {
        status: 503,
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      },
    )
  }
  const url = new URL(request.url)
  const target = new URL(url.pathname + url.search, env.API_ORIGIN)
  return fetch(new Request(target, request))
}
