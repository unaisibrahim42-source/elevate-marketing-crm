import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { updateCampaignAction } from "@/lib/actions/campaign-actions";
import { CAMPAIGN_TYPES, campaignTypeLabel } from "@/lib/campaign-types";

function toDateInputValue(date: Date | null): string {
  return date ? date.toISOString().slice(0, 10) : "";
}

export default async function EditCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [campaign, clients] = await Promise.all([
    prisma.campaign.findUnique({ where: { id } }),
    prisma.client.findMany({ where: { status: { not: "ARCHIVED" } }, select: { id: true, businessName: true } }),
  ]);

  if (!campaign) notFound();

  const action = updateCampaignAction.bind(null, campaign.id);

  return (
    <div className="max-w-2xl space-y-5">
      <h2 className="crm-heading text-lg">Edit: {campaign.title}</h2>

      <form action={action} className="crm-panel p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="crm-label block mb-1.5">Title</label>
            <input name="title" defaultValue={campaign.title} required className="crm-input" />
          </div>
          <div>
            <label className="crm-label block mb-1.5">Type</label>
            <select name="type" defaultValue={campaign.type} required className="crm-input crm-select">
              {CAMPAIGN_TYPES.map((t) => (
                <option key={t} value={t}>
                  {campaignTypeLabel(t)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="crm-label block mb-1.5">Client</label>
            <select name="clientId" defaultValue={campaign.clientId ?? ""} className="crm-input crm-select">
              <option value="">No client assigned</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.businessName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="crm-label block mb-1.5">Start date</label>
            <input name="startDate" type="date" defaultValue={toDateInputValue(campaign.startDate)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label block mb-1.5">End date</label>
            <input name="endDate" type="date" defaultValue={toDateInputValue(campaign.endDate)} className="crm-input" />
          </div>
        </div>
        <div>
          <label className="crm-label block mb-1.5">Description — what is this campaign?</label>
          <textarea name="description" defaultValue={campaign.description ?? ""} rows={4} className="crm-input resize-none" />
        </div>
        <button type="submit" className="crm-btn crm-btn-primary px-6 py-2.5">
          Save Changes
        </button>
      </form>
    </div>
  );
}
