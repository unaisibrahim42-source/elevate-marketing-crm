import * as webpush from "web-push";
import { prisma } from "@/lib/db";

const vapidPublicKey = process.env.VAPID_PUBLIC_KEY ?? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidSubject = process.env.VAPID_SUBJECT ?? "mailto:unais@elevatecreativemedia.co.uk";

const configured = Boolean(vapidPublicKey && vapidPrivateKey);

if (configured) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey!, vapidPrivateKey!);
}

// Maps a notify() call's related entity to a URL so a tapped push opens
// the right screen, mirroring the links already used on the Overview page.
function urlForEntity(relatedEntityType?: string | null, relatedEntityId?: string | null): string {
  switch (relatedEntityType) {
    case "Task":
      return relatedEntityId ? `/crm/tasks?open=${relatedEntityId}` : "/crm/tasks";
    case "Invoice":
      return relatedEntityId ? `/crm/documents/invoices/${relatedEntityId}` : "/crm/documents";
    case "Contract":
      return relatedEntityId ? `/crm/documents?tab=contracts&open=${relatedEntityId}` : "/crm/documents?tab=contracts";
    case "CalendarEvent":
      return "/crm/calendar";
    case "Campaign":
      return "/crm/campaigns";
    default:
      return "/crm/overview";
  }
}

export async function sendPush(params: {
  userId?: string | null;
  title: string;
  body?: string | null;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
}) {
  if (!configured) return;

  const subscriptions = await prisma.pushSubscription.findMany({
    where: params.userId ? { userId: params.userId } : undefined,
  });
  if (subscriptions.length === 0) return;

  const payload = JSON.stringify({
    title: params.title,
    body: params.body ?? "",
    url: urlForEntity(params.relatedEntityType, params.relatedEntityId),
  });

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        );
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number } | null)?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => null);
        }
      }
    })
  );
}
