import { requireAuth } from "../../../../lib/api-auth";
import { listNotificationsForUser } from "../../../../lib/notifications-list";

export const dynamic = "force-dynamic";
// Vercel caps serverless execution time (60s on Hobby), so the stream ends
// before that limit and EventSource reconnects on its own.
export const maxDuration = 60;

const TICK_MS = 15_000;
const STREAM_LIFETIME_MS = 55_000;

function sseData(payload: unknown) {
  return `data: ${JSON.stringify(payload)}\n\n`;
}

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }
  const userId = auth.user!.id;

  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let tickTimer: ReturnType<typeof setInterval> | undefined;
      let endTimer: ReturnType<typeof setTimeout> | undefined;
      let closed = false;
      let fingerprint = "";

      cleanup = () => {
        if (closed) return;
        closed = true;
        if (tickTimer) clearInterval(tickTimer);
        if (endTimer) clearTimeout(endTimer);
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      const send = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };

      const push = async (force = false) => {
        try {
          const payload = await listNotificationsForUser(userId);
          const next = `${payload.unreadCount}:${payload.notifications.length}:${payload.notifications[0]?.id ?? ""}`;
          if (force || next !== fingerprint) {
            fingerprint = next;
            send(sseData(payload));
          }
        } catch {
          // Transient failure: keep the stream open, the next tick retries.
        }
      };

      request.signal.addEventListener("abort", cleanup);

      // Tell the browser how long to wait before reconnecting after this
      // stream ends, then send the initial snapshot right away.
      send("retry: 5000\n\n");
      await push(true);
      if (closed) return;

      tickTimer = setInterval(() => {
        send(": ping\n\n");
        void push();
      }, TICK_MS);

      endTimer = setTimeout(cleanup, STREAM_LIFETIME_MS);
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
