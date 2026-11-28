"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

function str(formData: FormData, key: string): string | null {
  const v = formData.get(key);
  if (v === null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

function dateVal(formData: FormData, key: string): Date | null {
  const v = str(formData, key);
  return v ? new Date(v) : null;
}

function buildCampaignData(formData: FormData) {
  return {
    title: str(formData, "title") ?? "Untitled Campaign",
    description: str(formData, "description"),
    type: str(formData, "type") ?? "OTHER",
    clientId: str(formData, "clientId"),
    startDate: dateVal(formData, "startDate"),
    endDate: dateVal(formData, "endDate"),
  };
}

export async function createCampaignAction(formData: FormData) {
  const user = await requireUser();
  const campaign = await prisma.campaign.create({
    data: { ...buildCampaignData(formData), createdById: user.id },
  });

  await logActivity({
    userId: user.id,
    action: "CREATE",
    entityType: "Campaign",
    entityId: campaign.id,
    clientId: campaign.clientId,
    description: `${user.name} added the campaign idea "${campaign.title}"`,
  });

  revalidatePath("/crm/campaigns");
}

export async function updateCampaignAction(campaignId: string, formData: FormData) {
  const user = await requireUser();
  const campaign = await prisma.campaign.update({
    where: { id: campaignId },
    data: buildCampaignData(formData),
  });

  await logActivity({
    userId: user.id,
    action: "UPDATE",
    entityType: "Campaign",
    entityId: campaign.id,
    clientId: campaign.clientId,
    description: `${user.name} updated the campaign "${campaign.title}"`,
  });

  revalidatePath("/crm/campaigns");
  redirect("/crm/campaigns");
}

export async function setCampaignStatusAction(campaignId: string, status: string) {
  const user = await requireUser();
  const campaign = await prisma.campaign.update({
    where: { id: campaignId },
    data: { status },
  });

  await logActivity({
    userId: user.id,
    action: "STATUS_CHANGE",
    entityType: "Campaign",
    entityId: campaign.id,
    clientId: campaign.clientId,
    description: `${user.name} marked "${campaign.title}" as ${status.toLowerCase()}`,
  });

  revalidatePath("/crm/campaigns");
}

export async function deleteCampaignAction(campaignId: string) {
  const user = await requireUser();
  const campaign = await prisma.campaign.delete({ where: { id: campaignId } }).catch(() => null);
  if (campaign) {
    await logActivity({
      userId: user.id,
      action: "DELETE",
      entityType: "Campaign",
      entityId: campaignId,
      description: `${user.name} removed the campaign "${campaign.title}"`,
    });
  }
  revalidatePath("/crm/campaigns");
}
