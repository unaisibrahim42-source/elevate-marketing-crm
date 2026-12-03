"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

type PushSubscriptionJSON = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

export async function subscribePushAction(subscription: PushSubscriptionJSON) {
  const user = await requireUser();
  await prisma.pushSubscription.upsert({
    where: { endpoint: subscription.endpoint },
    update: { userId: user.id, p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
    create: {
      userId: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    },
  });
}

export async function unsubscribePushAction(endpoint: string) {
  await requireUser();
  await prisma.pushSubscription.delete({ where: { endpoint } }).catch(() => null);
}

export async function hasPushSubscriptionAction(endpoint: string): Promise<boolean> {
  await requireUser();
  const sub = await prisma.pushSubscription.findUnique({ where: { endpoint } });
  return Boolean(sub);
}
