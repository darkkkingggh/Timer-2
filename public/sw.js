/* Synapse Service Worker — Live Background Timer Notifications & Offline Shell */
const CACHE_NAME = 'synapse-v2';
const TIMER_TAG = 'neet-focus-timer';
const COMPLETE_TAG = 'neet-focus-complete';

let swTimer = null; // { running, mode, subject, totalSeconds, targetEndMs, secondsLeft }
let swTickInterval = null;

function formatMmSs(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function buildProgressBar(pct) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const filled = Math.round(clamped / 10);
  return '▓'.repeat(filled) + '░'.repeat(10 - filled) + ` ${clamped}%`;
}

function formatClockTime(tsMs) {
  try {
    return new Date(tsMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

async function showLiveTimerNotification(state) {
  if (!state) return;
  const now = Date.now();
  const remaining =
    state.running && state.targetEndMs
      ? Math.max(0, Math.ceil((state.targetEndMs - now) / 1000))
      : Math.max(0, Math.floor(state.secondsLeft || 0));

  const total = Math.max(1, state.totalSeconds || 1);
  const pct = ((total - remaining) / total) * 100;
  const label = state.mode === 'study' ? state.subject || 'Focus' : 'Break';
  const statusText = state.running ? 'Running' : 'Paused';
  const endsAt = state.running && state.targetEndMs ? ` · Ends ${formatClockTime(state.targetEndMs)}` : '';

  const title = `${formatMmSs(remaining)} left · ${label} (${statusText})`;
  const body = `${buildProgressBar(pct)}${endsAt}\nTap Pause/Resume or open Synapse`;

  try {
    await self.registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: TIMER_TAG,
      renotify: false,
      silent: true,
      requireInteraction: state.running,
      data: { url: '/?view=timer', actionTarget: 'timer' },
      actions: [
        { action: 'toggle', title: state.running ? 'Pause' : 'Resume' },
        { action: 'open', title: 'Open' },
      ],
    });
  } catch {
    // Ignore if platform rejects notification options (fallback handled gracefully)
    try {
      await self.registration.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        tag: TIMER_TAG,
        silent: true,
      });
    } catch {
      // No notification permission
    }
  }
}

async function showCompletionNotification(state) {
  const isStudy = state.mode === 'study';
  const mins = Math.max(1, Math.round((state.totalSeconds || 60) / 60));
  const title = isStudy
    ? `${state.subject || 'Focus'} Study Block Complete!`
    : 'Recovery Break Complete!';
  const body = isStudy
    ? `${mins} min finished (+${mins * 2} XP). Time for a break!`
    : 'Ready to start your next NEET focus block.';

  try {
    const existing = await self.registration.getNotifications({ tag: TIMER_TAG });
    existing.forEach((n) => n.close());
  } catch {
    // ignore
  }

  try {
    await self.registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: COMPLETE_TAG,
      renotify: true,
      requireInteraction: true,
      vibrate: [200, 100, 200],
      data: { url: '/?view=timer' },
      actions: [{ action: 'open', title: 'Open Synapse' }],
    });
  } catch {
    // ignore
  }
}

function stopSwTicker() {
  if (swTickInterval) {
    clearInterval(swTickInterval);
    swTickInterval = null;
  }
}

function startSwTicker() {
  stopSwTicker();
  if (!swTimer || !swTimer.running || !swTimer.targetEndMs) return;

  // Lightweight background countdown updater every 10s (updates same notification tag silently)
  swTickInterval = setInterval(() => {
    if (!swTimer || !swTimer.running || !swTimer.targetEndMs) {
      stopSwTicker();
      return;
    }
    const remaining = Math.ceil((swTimer.targetEndMs - Date.now()) / 1000);
    if (remaining <= 0) {
      const done = { ...swTimer };
      swTimer = null;
      stopSwTicker();
      void showCompletionNotification(done);
      return;
    }
    swTimer.secondsLeft = remaining;
    void showLiveTimerNotification(swTimer);
  }, 10000);
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(['/', '/manifest.webmanifest', '/icon.svg', '/pwa-192x192.png', '/pwa-512x512.png']).catch(() => undefined)
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Skip cross-origin API/Firebase/Auth requests so live sync always hits network
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => undefined);
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('/')))
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || !data.type) return;

  if (data.type === 'TIMER_SYNC') {
    swTimer = data.payload;
    if (data.showNow) {
      event.waitUntil(showLiveTimerNotification(swTimer));
    }
    if (swTimer && swTimer.running) {
      startSwTicker();
    } else {
      stopSwTicker();
    }
  } else if (data.type === 'TIMER_COMPLETE') {
    swTimer = null;
    stopSwTicker();
    event.waitUntil(showCompletionNotification(data.payload || {}));
  } else if (data.type === 'TIMER_STOP') {
    swTimer = null;
    stopSwTicker();
    event.waitUntil(
      self.registration
        .getNotifications({ tag: TIMER_TAG })
        .then((list) => list.forEach((n) => n.close()))
        .catch(() => undefined)
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  const action = event.action;
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      if (action === 'toggle') {
        if (clients.length > 0) {
          clients.forEach((c) => c.postMessage({ type: 'NOTIFICATION_TOGGLE_TIMER' }));
          return;
        }
        // No open tab: update SW-tracked state so notification reflects toggle
        if (swTimer) {
          if (swTimer.running) {
            const left = Math.max(0, Math.ceil((swTimer.targetEndMs - Date.now()) / 1000));
            swTimer = { ...swTimer, running: false, secondsLeft: left, targetEndMs: null };
            stopSwTicker();
          } else {
            swTimer = {
              ...swTimer,
              running: true,
              targetEndMs: Date.now() + (swTimer.secondsLeft || 0) * 1000,
            };
            startSwTicker();
          }
          return showLiveTimerNotification(swTimer);
        }
      }

      const targetUrl = (event.notification.data && event.notification.data.url) || '/?view=timer';
      for (const client of clients) {
        if ('focus' in client) {
          client.postMessage({ type: 'NOTIFICATION_OPEN_TIMER' });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
