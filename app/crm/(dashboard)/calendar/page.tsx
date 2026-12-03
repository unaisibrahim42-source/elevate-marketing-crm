import Link from "next/link";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { Panel, EmptyState } from "@/components/crm/ui";
import { statusTone, toneClass, toneDotColor } from "@/lib/status";
import { formatUKDate, formatTimeLabel } from "@/lib/dates";
import { createEventAction, deleteEventAction } from "@/lib/actions/calendar-actions";

const EVENT_TYPES = ["MEETING", "SHOOT", "CALL", "DEADLINE", "OTHER"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string; selected?: string }>;
}) {
  const { year: yearParam, month: monthParam, selected: selectedParam } = await searchParams;
  const now = new Date();
  const year = yearParam ? parseInt(yearParam, 10) : now.getFullYear();
  const month = monthParam ? parseInt(monthParam, 10) : now.getMonth() + 1; // 1-indexed
  const todayKey = toDateKey(now);
  const selectedDateKey = selectedParam ?? todayKey;

  const firstOfMonth = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const startWeekday = firstOfMonth.getDay();
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

  const gridStart = new Date(year, month - 1, 1 - startWeekday);
  const gridEnd = new Date(year, month - 1, 1 - startWeekday + totalCells - 1, 23, 59, 59, 999);

  const [events, contractRenewals, clients, projects] = await Promise.all([
    prisma.calendarEvent.findMany({
      where: { date: { gte: gridStart, lte: gridEnd } },
      include: { client: true, createdBy: true },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
    }),
    prisma.contract.findMany({
      where: { endDate: { gte: gridStart, lte: gridEnd } },
      include: { client: true },
      orderBy: { endDate: "asc" },
    }),
    prisma.client.findMany({ where: { status: { not: "ARCHIVED" } }, select: { id: true, businessName: true } }),
    prisma.project.findMany({ select: { id: true, title: true } }),
  ]);

  const eventsByDay = new Map<string, typeof events>();
  for (const e of events) {
    const key = toDateKey(e.date);
    if (!eventsByDay.has(key)) eventsByDay.set(key, []);
    eventsByDay.get(key)!.push(e);
  }

  const renewalsByDay = new Map<string, typeof contractRenewals>();
  for (const c of contractRenewals) {
    const key = toDateKey(c.endDate!);
    if (!renewalsByDay.has(key)) renewalsByDay.set(key, []);
    renewalsByDay.get(key)!.push(c);
  }

  const cells: Date[] = [];
  for (let i = 0; i < totalCells; i++) {
    cells.push(new Date(year, month - 1, 1 - startWeekday + i));
  }

  const prevMonth = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  const nextMonth = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  const monthLabel = firstOfMonth.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const selectedEvents = eventsByDay.get(selectedDateKey) ?? [];
  const selectedRenewals = renewalsByDay.get(selectedDateKey) ?? [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href={`/crm/calendar?year=${prevMonth.year}&month=${prevMonth.month}`} className="crm-btn crm-btn-ghost p-2">
            <ChevronLeft size={15} />
          </Link>
          <h2 className="crm-heading text-lg w-52 text-center" style={{ color: "var(--crm-cyan)" }}>
            {monthLabel}
          </h2>
          <Link href={`/crm/calendar?year=${nextMonth.year}&month=${nextMonth.month}`} className="crm-btn crm-btn-ghost p-2">
            <ChevronRight size={15} />
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs" style={{ color: "var(--crm-text-faint)" }}>
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "var(--crm-lime)" }} />
            Contract renewal
          </span>
          <Link href={`/crm/calendar?year=${now.getFullYear()}&month=${now.getMonth() + 1}&selected=${todayKey}`} className="crm-btn crm-btn-ghost">
            Today
          </Link>
        </div>
      </div>

      <div className="crm-panel p-3">
        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((w) => (
            <div key={w} className="crm-label text-center py-1">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            const key = toDateKey(d);
            const isCurrentMonth = d.getMonth() === month - 1;
            const isToday = key === todayKey;
            const isSelected = key === selectedDateKey;
            const dayEvents = eventsByDay.get(key) ?? [];
            const dayRenewals = renewalsByDay.get(key) ?? [];
            const totalItems = dayEvents.length + dayRenewals.length;
            return (
              <Link
                key={i}
                href={`/crm/calendar?year=${year}&month=${month}&selected=${key}`}
                className="p-1.5 flex flex-col gap-1 min-h-24 sm:min-h-28"
                style={{
                  opacity: isCurrentMonth ? 1 : 0.35,
                  background: "var(--crm-panel-raised)",
                  border: "1px solid",
                  borderColor: isSelected ? "var(--crm-lime)" : isToday ? "var(--crm-cyan)" : "var(--crm-border)",
                  borderRadius: 4,
                  boxShadow: isSelected ? "0 0 0 1px var(--crm-lime)" : "none",
                }}
              >
                <span className="text-xs font-semibold" style={{ color: isToday ? "var(--crm-cyan)" : "var(--crm-text-dim)" }}>
                  {d.getDate()}
                </span>
                <div className="flex flex-col gap-0.5 overflow-hidden">
                  {dayEvents.slice(0, 4).map((e) => (
                    <div key={e.id} className="flex items-center gap-1 min-w-0">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ background: toneDotColor[statusTone(e.type)] }}
                      />
                      {e.startTime && (
                        <span className="shrink-0" style={{ fontSize: "9px", color: "var(--crm-text-faint)" }}>
                          {formatTimeLabel(e.startTime)}
                        </span>
                      )}
                      <span className="truncate" style={{ fontSize: "9px", color: "var(--crm-text-dim)" }}>
                        {e.title}
                      </span>
                    </div>
                  ))}
                  {dayRenewals.slice(0, Math.max(0, 4 - dayEvents.length)).map((c) => (
                    <div key={c.id} className="flex items-center gap-1 min-w-0">
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "var(--crm-lime)" }} />
                      <span className="truncate font-semibold" style={{ fontSize: "9px", color: "var(--crm-lime)" }}>
                        Renews: {c.client.businessName}
                      </span>
                    </div>
                  ))}
                  {totalItems > 4 && (
                    <span className="text-[9px]" style={{ color: "var(--crm-text-faint)" }}>
                      +{totalItems - 4} more
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title={`Events — ${formatUKDate(selectedDateKey)}`}>
          {selectedEvents.length === 0 && selectedRenewals.length === 0 ? (
            <EmptyState message="Nothing booked on this day." />
          ) : (
            <ul className="space-y-3">
              {selectedRenewals.map((c) => (
                <li key={c.id} className="crm-panel-raised p-3" style={{ borderColor: "var(--crm-lime)" }}>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/crm/documents?tab=contracts&open=${c.id}`}
                      className="text-sm font-medium hover:underline truncate"
                      style={{ color: "var(--crm-lime)" }}
                    >
                      {c.name}
                    </Link>
                    <span className="crm-badge crm-badge-red">Renewal</span>
                  </div>
                  <p className="text-xs mt-1" style={{ color: "var(--crm-text-faint)" }}>
                    {c.client.businessName}
                  </p>
                </li>
              ))}
              {selectedEvents.map((e) => (
                <li key={e.id} className="crm-panel-raised p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Link href={`/crm/calendar/${e.id}/edit`} className="text-sm font-medium hover:underline truncate">
                      {e.title}
                    </Link>
                    <span className={`crm-badge ${toneClass[statusTone(e.type)]}`}>{e.type.replace("_", " ")}</span>
                  </div>
                  <p className="text-xs mt-1" style={{ color: "var(--crm-text-faint)" }}>
                    {[
                      e.startTime && e.endTime
                        ? `${formatTimeLabel(e.startTime)}–${formatTimeLabel(e.endTime)}`
                        : formatTimeLabel(e.startTime),
                      e.location,
                      e.client?.businessName,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "No time or location set"}
                  </p>
                  {e.description && (
                    <p className="text-xs mt-1" style={{ color: "var(--crm-text-dim)" }}>
                      {e.description}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-2 pt-2 border-t" style={{ borderColor: "var(--crm-border)" }}>
                    <span className="text-xs" style={{ color: "var(--crm-text-faint)" }}>
                      Booked by {e.createdBy?.name ?? "—"}
                    </span>
                    <form action={deleteEventAction.bind(null, e.id)}>
                      <button className="crm-btn-ghost crm-btn p-1.5" aria-label="Remove">
                        <Trash2 size={12} />
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Add to Calendar">
          <form action={createEventAction} className="space-y-3">
            <div>
              <label className="crm-label block mb-1.5">Title</label>
              <input name="title" required className="crm-input" placeholder="e.g. Shoot at Smokyz" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="crm-label block mb-1.5">Type</label>
                <select name="type" defaultValue="MEETING" className="crm-input crm-select">
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="crm-label block mb-1.5">Date</label>
                <input name="date" type="date" defaultValue={selectedDateKey} className="crm-input" />
              </div>
              <div>
                <label className="crm-label block mb-1.5">Start time</label>
                <input name="startTime" type="time" className="crm-input" />
              </div>
              <div>
                <label className="crm-label block mb-1.5">End time</label>
                <input name="endTime" type="time" className="crm-input" />
              </div>
            </div>
            <div>
              <label className="crm-label block mb-1.5">Location</label>
              <input name="location" className="crm-input" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="crm-label block mb-1.5">Client (optional)</label>
                <select name="clientId" defaultValue="" className="crm-input crm-select">
                  <option value="">—</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.businessName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="crm-label block mb-1.5">Project (optional)</label>
                <select name="projectId" defaultValue="" className="crm-input crm-select">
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
              <textarea name="description" rows={2} className="crm-input resize-none" />
            </div>
            <button type="submit" className="crm-btn crm-btn-primary w-full justify-center">
              Add to Calendar
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
