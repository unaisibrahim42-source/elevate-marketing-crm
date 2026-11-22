"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logActivity, notify } from "@/lib/activity";

function str(formData: FormData, key: string): string | null {
  const v = formData.get(key);
  if (v === null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

function buildEventData(formData: FormData) {
  const dateStr = str(formData, "date");
  return {
    title: str(formData, "title") ?? "Untitled",
    description: str(formData, "description"),
    date: dateStr ? new Date(dateStr) : new Date(),
    startTime: str(formData, "startTime"),
    endTime: str(formData, "endTime"),
    type: str(formData, "type") ?? "OTHER",
    location: str(formData, "location"),
    clientId: str(formData, "clientId"),
    projectId: str(formData, "projectId"),
  };
}

export async function createEventAction(formData: FormData) {
  const user = await requireUser();
  const event = await prisma.calendarEvent.create({
    data: { ...buildEventData(formData), createdById: user.id },
  });

  await logActivity({
    userId: user.id,
    action: "CREATE",
    entityType: "CalendarEvent",
    entityId: event.id,
    clientId: event.clientId,
    description: `${user.name} booked "${event.title}" on ${event.date.toLocaleDateString("en-GB")}`,
  });

  await notify({
    type: "CALENDAR_EVENT_CREATED",
    title: `New on the calendar: ${event.title}`,
    body: `${event.date.toLocaleDateString("en-GB")} — added by ${user.name}`,
    relatedEntityType: "CalendarEvent",
    relatedEntityId: event.id,
  });

  const d = event.date;
  revalidatePath("/crm/calendar");
  redirect(`/crm/calendar?year=${d.getFullYear()}&month=${d.getMonth() + 1}&selected=${d.toISOString().slice(0, 10)}`);
}

export async function updateEventAction(eventId: string, formData: FormData) {
  const user = await requireUser();
  const event = await prisma.calendarEvent.update({
    where: { id: eventId },
    data: buildEventData(formData),
  });

  await logActivity({
    userId: user.id,
    action: "UPDATE",
    entityType: "CalendarEvent",
    entityId: event.id,
    clientId: event.clientId,
    description: `${user.name} updated "${event.title}"`,
  });

  const d = event.date;
  revalidatePath("/crm/calendar");
  redirect(`/crm/calendar?year=${d.getFullYear()}&month=${d.getMonth() + 1}&selected=${d.toISOString().slice(0, 10)}`);
}

export async function deleteEventAction(eventId: string) {
  const user = await requireUser();
  const event = await prisma.calendarEvent.delete({ where: { id: eventId } }).catch(() => null);
  if (event) {
    await logActivity({
      userId: user.id,
      action: "DELETE",
      entityType: "CalendarEvent",
      entityId: eventId,
      description: `${user.name} removed "${event.title}" from the calendar`,
    });
  }
  revalidatePath("/crm/calendar");
}
