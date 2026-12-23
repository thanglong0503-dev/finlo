// Chỉ phục vụ thông báo báo giá: bấm vào thông báo thì mở đúng trang. Không lưu đệm trang nào.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const link = new URL(e.notification.data?.link ?? "/canh-bao", self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (ds) => {
      const c = ds.find((x) => x.url === link) ?? ds[0];
      if (!c) return self.clients.openWindow(link);
      await c.focus();
      if (c.url !== link) await c.navigate(link).catch(() => self.clients.openWindow(link));
    }),
  );
});
