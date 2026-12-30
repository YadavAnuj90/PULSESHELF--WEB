self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data?.json() || {};
  } catch {
    /* Text-only relays */
  }
  event.waitUntil(
    self.registration.showNotification(payload.title || "PulseShelf stock alert", {
      body: payload.message || payload.body || "Review stock changes in your workspace.",
      icon: "/brand/pulseshelf-mark-128.png",
      tag: payload.incidentId || undefined,
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/alerts"));
});
