import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Compass } from "lucide-react";
import { api, qs } from "../lib/api";
import { useDocumentTitle } from "../lib/hooks";
import { formatDay, timeZoneLabel, userTimeZone } from "../lib/format";
import { Button, EmptyState, ErrorState, PageHeader } from "../components/ui/primitives";
import { SessionCard, SessionSkeleton } from "../components/pods/Sessions";

export default function Schedule() {
  useDocumentTitle("Schedule");
  const [scope, setScope] = useState("upcoming");
  const q = useQuery({ queryKey: ["sessions", "mine", scope], queryFn: () => api.get(`/api/me/sessions${qs({ scope })}`) });
  const groups = [];
  for (const s of q.data?.items || []) {
    const day = formatDay(s.starts_at);
    const g = groups[groups.length - 1];
    if (g && g.day === day) g.items.push(s); else groups.push({ day, items: [s] });
  }
  return (
    <div className="page narrow">
      <PageHeader title="Schedule" description={`Sessions across all your pods, shown in your time zone (${userTimeZone()}, ${timeZoneLabel()}).`} />
      <div className="segmented" role="radiogroup" aria-label="Which sessions">
        <button role="radio" aria-checked={scope === "upcoming"} onClick={() => setScope("upcoming")}>Upcoming</button>
        <button role="radio" aria-checked={scope === "past"} onClick={() => setScope("past")}>Past</button>
      </div>
      {q.isLoading ? <div className="stack"><SessionSkeleton /><SessionSkeleton /><SessionSkeleton /></div> : q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : groups.length === 0 ? (
        <EmptyState icon={CalendarDays} title={scope === "upcoming" ? "No upcoming sessions" : "No past sessions"} action={<Button icon={Compass} to="/discover">Find a pod</Button>}>
          {scope === "upcoming" ? "When your pods schedule study sessions, they'll show up here." : "Sessions you've attended will be listed here."}
        </EmptyState>
      ) : (
        <div className="stack-lg">
          {groups.map((g) => (
            <section key={g.day} aria-label={g.day} className="stack">
              <h2 className="day-heading">{g.day}</h2>
              {g.items.map((s) => <SessionCard key={s.id} session={s} showPod />)}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
