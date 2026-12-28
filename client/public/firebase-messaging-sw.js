self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch (error) {
    console.error("Could not read Firebase push payload", error);
    return;
  }

  const notification = payload.notification ?? {};
  const data = payload.data ?? {};
  const notificationId = data.id;
  event.waitUntil(
    self.registration.showNotification(notification.title ?? "Quitech", {
      body: notification.body ?? "",
      icon: "/quitech-icon-512.png",
      ...(notificationId ? { tag: `quitech-${notificationId}` } : {}),
      data: {
        notificationId,
        url: data.url ?? null,
        type: data.type ?? "general",
      },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url;
  const path =
    typeof url === "string" && url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")
      ? url
      : "/";
  const target = new URL(path, self.location.origin);

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (windows) => {
      const existing = windows.find((client) => new URL(client.url).origin === target.origin);
      if (existing) {
        await existing.navigate(target.href);
        await existing.focus();
        return;
      }
      await self.clients.openWindow(target.href);
    }),
  );
});
