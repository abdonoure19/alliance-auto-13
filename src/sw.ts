/// <reference lib="webworker" />
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { CacheFirst, NetworkFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>
}

const OFFLINE_HTML = `<!doctype html>
<html lang="fr" dir="ltr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
  <meta name="theme-color" content="#0B1630" />
  <title>Hors ligne | AA13 Admin</title>
  <style>
    body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px;background:#070D1A;color:#fff;font-family:system-ui,-apple-system,sans-serif}
    .card{max-width:420px;width:100%;background:#0B1630;border:1px solid rgba(201,206,214,.25);border-radius:12px;padding:24px;text-align:center}
    h1{margin:0 0 8px;font-size:20px}
    p{margin:0 0 16px;color:#C9CED6;line-height:1.5;font-size:15px}
    .ar{direction:rtl;font-size:16px;margin-top:16px;padding-top:16px;border-top:1px solid rgba(201,206,214,.2)}
    .actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:20px}
    a,button{min-height:44px;padding:0 18px;border-radius:8px;font-weight:600;font-size:15px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
    button{background:#1F6FEB;color:#fff;border:0}
    a{background:transparent;color:#8CC2FF;border:1px solid rgba(201,206,214,.35)}
  </style>
</head>
<body>
  <main class="card">
    <h1>Connexion indisponible</h1>
    <p>Cette page admin n’est pas encore enregistrée hors-ligne. Vos modifications en attente seront synchronisées dès le retour du réseau.</p>
    <div class="ar" lang="ar">
      <h1>لا يوجد اتصال بالإنترنت</h1>
      <p>هذه الصفحة غير محفوظة للعمل دون اتصال بعد. ستتم مزامنة التعديلات المعلّقة فور عودة الشبكة.</p>
    </div>
    <div class="actions">
      <button type="button" onclick="location.reload()">Réessayer / إعادة المحاولة</button>
      <a href="/admin">Accueil Admin</a>
    </div>
  </main>
</body>
</html>`

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

self.addEventListener('message', (event) => {
  if (event.data && (event.data as { type?: string }).type === 'SKIP_WAITING') {
    void self.skipWaiting()
  }
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// Self-hosted fonts (WOFF/WOFF2) — Cache-First
registerRoute(
  ({ request, url }) => request.destination === 'font' || /\.(?:woff2?|ttf|otf)$/i.test(url.pathname),
  new CacheFirst({
    cacheName: 'aa13-admin-fonts',
    plugins: [new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 365 * 24 * 60 * 60 })],
  }),
)

// Supabase REST / Edge GET reads — Network-First with timeout
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    (url.hostname.endsWith('.supabase.co') || url.pathname.startsWith('/rest/v1/') || url.pathname.startsWith('/functions/v1/')),
  new NetworkFirst({
    cacheName: 'aa13-admin-api',
    networkTimeoutSeconds: 6,
    plugins: [new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 10 * 60 })],
  }),
)

// Admin navigation handler ONLY — public pages are never intercepted by this SW.
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.mode !== 'navigate') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin || !url.pathname.startsWith('/admin')) {
    return
  }

  event.respondWith(
    (async () => {
      const navCache = await caches.open('aa13-admin-nav')
      try {
        const res = await fetch(request)
        if (res.ok) {
          void navCache.put(request, res.clone())
        }
        return res
      } catch {
        const cachedExact = await navCache.match(request)
        if (cachedExact) return cachedExact

        // Allow root /admin entry to boot from precached SPA shell
        if (url.pathname === '/admin' || url.pathname === '/admin/' || url.pathname === '/admin/login') {
          const shell = await matchPrecache('/index.html')
          if (shell) return shell
        }

        return new Response(OFFLINE_HTML, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        })
      }
    })(),
  )
})

interface PushPayload {
  title?: string
  body?: string
  url?: string
  tag?: string
}

self.addEventListener('push', (event) => {
  let payload: PushPayload = {}
  if (event.data) {
    try {
      payload = event.data.json() as PushPayload
    } catch {
      payload = { body: event.data.text() }
    }
  }

  const title = payload.title?.trim() || 'ALLIANCE AUTO 13 Admin'
  const body = payload.body?.trim() || 'Nouvelle activité dans le showroom.'
  const targetUrl = typeof payload.url === 'string' && payload.url.startsWith('/admin') ? payload.url : '/admin'

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/admin-icon-192.png',
      badge: '/admin-icon-192.png',
      tag: payload.tag || 'aa13-admin-alert',
      data: { url: targetUrl },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const rawUrl = (event.notification.data as { url?: string } | null)?.url
  const targetUrl = typeof rawUrl === 'string' && rawUrl.startsWith('/admin') ? rawUrl : '/admin'

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of windowClients) {
        if ('focus' in client && client.url.includes('/admin')) {
          await client.focus()
          if ('navigate' in client) {
            await client.navigate(targetUrl)
          }
          return
        }
      }
      await self.clients.openWindow(targetUrl)
    })(),
  )
})
