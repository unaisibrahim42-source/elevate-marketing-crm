import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { EmptyState } from "@/components/crm/ui";
import { formatUKDate } from "@/lib/dates";
import { createCampaignAction, setCampaignStatusAction, deleteCampaignAction } from "@/lib/actions/campaign-actions";
import InlineStatusSelect from "@/components/crm/InlineStatusSelect";
import { CAMPAIGN_TYPES, CAMPAIGN_STATUSES, campaignTypeLabel, campaignTypeGroupLabel } from "@/lib/campaign-types";

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string; status?: string }>;
}) {
  const { clientId, status } = await searchParams;

  const [campaigns, clients] = await Promise.all([
    prisma.campaign.findMany({
      where: {
        ...(clientId ? { clientId } : {}),
        ...(status ? { status } : {}),
      },
      include: { client: true },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.client.findMany({ where: { status: { not: "ARCHIVED" } }, select: { id: true, businessName: true } }),
  ]);

  return (
    <div className="space-y-5">
      <div className="crm-panel p-4">
        <p className="crm-label mb-3">Add Campaign Idea</p>
        <form action={createCampaignAction} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          <input name="title" placeholder="Campaign title" required className="crm-input sm:col-span-2" />
          <select name="type" defaultValue="SOCIAL_MEDIA" required className="crm-input crm-select">
            {CAMPAIGN_TYPES.map((t) => (
              <option key={t} value={t}>
                {campaignTypeLabel(t)}
              </option>
            ))}
          </select>
          <select name="clientId" defaultValue="" className="crm-input crm-select">
            <option value="">No client assigned</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.businessName}
              </option>
            ))}
          </select>
          <input name="startDate" type="date" className="crm-input" />
          <input name="endDate" type="date" className="crm-input" />
          <input name="description" placeholder="Description — what is this campaign?" className="crm-input sm:col-span-2 lg:col-span-2" />
          <button type="submit" className="crm-btn crm-btn-primary">
            <Plus size={14} /> Add
          </button>
        </form>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <Link
            href={`/crm/campaigns${clientId ? `?clientId=${clientId}` : ""}`}
            className="crm-badge"
            style={{ borderColor: !status ? "var(--crm-lime)" : "var(--crm-border-strong)", color: !status ? "var(--crm-lime)" : "var(--crm-text-dim)" }}
          >
            All
          </Link>
          {CAMPAIGN_STATUSES.map((s) => (
            <Link
              key={s}
              href={`/crm/campaigns?status=${s}${clientId ? `&clientId=${clientId}` : ""}`}
              className="crm-badge"
              style={{ borderColor: status === s ? "var(--crm-lime)" : "var(--crm-border-strong)", color: status === s ? "var(--crm-lime)" : "var(--crm-text-dim)" }}
            >
              {s.charAt(0) + s.slice(1).toLowerCase()}
            </Link>
          ))}
        </div>
        <form method="get" className="flex items-center gap-1.5">
          <select name="clientId" defaultValue={clientId ?? ""} className="crm-input crm-select">
            <option value="">All clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.businessName}
              </option>
            ))}
          </select>
          <input type="hidden" name="status" value={status ?? ""} />
          <button type="submit" className="crm-btn crm-btn-ghost text-xs">
            Filter
          </button>
        </form>
      </div>

      {campaigns.length === 0 ? (
        <div className="crm-panel">
          <EmptyState message="No campaign ideas yet." />
        </div>
      ) : (
        <div className="space-y-6">
          {CAMPAIGN_TYPES.map((typeKey) => {
            const group = campaigns.filter((c) => c.type === typeKey);
            if (group.length === 0) return null;

            return (
              <div key={typeKey}>
                <p className="crm-label mb-2.5" style={{ color: "var(--crm-cyan)" }}>
                  {campaignTypeGroupLabel(typeKey)} <span style={{ color: "var(--crm-text-faint)" }}>({group.length})</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {group.map((c) => (
                    <div key={c.id} className="crm-panel p-4 flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold truncate" style={{ color: "var(--crm-text)" }}>
                            {c.title}
                          </p>
                          <p className="text-xs truncate" style={{ color: "var(--crm-text-dim)" }}>
                            {campaignTypeLabel(c.type)}
                            {c.client ? ` · ${c.client.businessName}` : " · No client"}
                          </p>
                        </div>
                        <InlineStatusSelect
                          value={c.status}
                          options={[...CAMPAIGN_STATUSES]}
                          onChange={setCampaignStatusAction.bind(null, c.id)}
                        />
                      </div>

                      {c.description && (
                        <p className="text-xs" style={{ color: "var(--crm-text-dim)" }}>
                          {c.description}
                        </p>
                      )}

                      {(c.startDate || c.endDate) && (
                        <p className="text-xs" style={{ color: "var(--crm-text-faint)" }}>
                          {c.startDate ? formatUKDate(c.startDate) : "—"} – {c.endDate ? formatUKDate(c.endDate) : "—"}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-2 mt-auto border-t" style={{ borderColor: "var(--crm-border)" }}>
                        <Link href={`/crm/campaigns/${c.id}/edit`} className="text-xs hover:underline" style={{ color: "var(--crm-cyan)" }}>
                          Edit
                        </Link>
                        <form action={deleteCampaignAction.bind(null, c.id)}>
                          <button className="crm-btn-ghost crm-btn p-1.5" aria-label="Remove">
                            <Trash2 size={12} />
                          </button>
                        </form>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
