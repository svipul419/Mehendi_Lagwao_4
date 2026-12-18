// Background worker: delivers queued staff notifications and runs scheduled publishes every 20 seconds.
// shortcut: in-process timer — fine for one server; move to a cron/queue worker when running several instances.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PUBLIC_STATIC_SITE === "1") return; // static deployment: no database, so no worker
  const { runDueJobs } = await import("./lib/schedule");
  const { runDueNotifications } = await import("./lib/notify");
  const tick = async () => {
    try {
      runDueJobs();
      await runDueNotifications();
    } catch (e) {
      console.error("[worker] tick failed", e);
    }
  };
  setInterval(tick, 20_000).unref();
  void tick();
}
