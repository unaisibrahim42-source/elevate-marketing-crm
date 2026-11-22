import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { updateEventAction } from "@/lib/actions/calendar-actions";

const EVENT_TYPES = ["MEETING", "SHOOT", "CALL", "DEADLINE", "OTHER"];

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [event, clients, projects] = await Promise.all([
    prisma.calendarEvent.findUnique({ where: { id } }),
    prisma.client.findMany({ where: { status: { not: "ARCHIVED" } }, select: { id: true, businessName: true } }),
    prisma.project.findMany({ select: { id: true, title: true } }),
  ]);

  if (!event) notFound();

  const action = updateEventAction.bind(null, event.id);

  return (
    <div className="max-w-xl space-y-5">
      <h2 className="crm-heading text-lg">Edit: {event.title}</h2>

      <form action={action} className="crm-panel p-4 space-y-4">
        <div>
          <label className="crm-label block mb-1.5">Title</label>
          <input name="title" defaultValue={event.title} required className="crm-input" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="crm-label block mb-1.5">Type</label>
            <select name="type" defaultValue={event.type} className="crm-input crm-select">
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="crm-label block mb-1.5">Date</label>
            <input name="date" type="date" defaultValue={event.date.toISOString().slice(0, 10)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label block mb-1.5">Start time</label>
            <input name="startTime" type="time" defaultValue={event.startTime ?? ""} className="crm-input" />
          </div>
          <div>
            <label className="crm-label block mb-1.5">End time</label>
            <input name="endTime" type="time" defaultValue={event.endTime ?? ""} className="crm-input" />
          </div>
        </div>
        <div>
          <label className="crm-label block mb-1.5">Location</label>
          <input name="location" defaultValue={event.location ?? ""} className="crm-input" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="crm-label block mb-1.5">Client</label>
            <select name="clientId" defaultValue={event.clientId ?? ""} className="crm-input crm-select">
              <option value="">—</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.businessName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="crm-label block mb-1.5">Project</label>
            <select name="projectId" defaultValue={event.projectId ?? ""} className="crm-input crm-select">
              <option value="">—</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="crm-label block mb-1.5">Notes</label>
          <textarea name="description" defaultValue={event.description ?? ""} rows={3} className="crm-input resize-none" />
        </div>
        <button type="submit" className="crm-btn crm-btn-primary px-6 py-2.5">
          Save Changes
        </button>
      </form>
    </div>
  );
}
