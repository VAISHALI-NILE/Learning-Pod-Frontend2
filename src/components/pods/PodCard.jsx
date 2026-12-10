import { Link } from "react-router-dom";
import { CalendarClock, Lock, ShieldCheck } from "lucide-react";
import { Chip, Peas, Avatar } from "../ui/primitives";

const MEMBERSHIP = {
  owner: { label: "You own this", tone: "accent" },
  member: { label: "Joined", tone: "green" },
  requested: { label: "Request pending", tone: "amber" },
  invited: { label: "Invited", tone: "accent" },
};

export function PodCard({ pod, compact }) {
  const m = MEMBERSHIP[pod.membership];
  return (
    <article className={`pod-card ${compact ? "compact" : ""}`}>
      <div className="pod-card-top">
        {pod.subject && <span className="eyebrow">{pod.subject}</span>}
        <div className="spacer" />
        {m && <Chip tone={m.tone}>{m.label}</Chip>}
        {!pod.is_public && <Chip icon={Lock}>Private</Chip>}
      </div>
      <h3 className="pod-card-title">
        {pod.id === "preview" ? pod.name : <Link to={`/pods/${pod.id}`} className="stretched">{pod.name}</Link>}
      </h3>
      <p className="pod-card-desc clamp-2">{pod.description}</p>
      {!compact && pod.tags?.length > 0 && (
        <div className="row-wrap">{pod.tags.slice(0, 3).map((t) => <Chip key={t}>#{t}</Chip>)}</div>
      )}
      <div className="pod-card-meta">
        <Peas count={pod.member_count} max={pod.max_members} />
        {pod.schedule && <span className="meta-item"><CalendarClock aria-hidden="true" /> {pod.schedule}</span>}
        {!compact && pod.is_public && pod.join_policy === "approval" && pod.membership === "none" && (
          <span className="meta-item"><ShieldCheck aria-hidden="true" /> Approval</span>
        )}
      </div>
      {!compact && pod.owner && (
        <div className="pod-card-owner">
          <Avatar user={pod.owner} size={22} />
          <span className="xs muted">Started by {pod.owner.first_name}</span>
        </div>
      )}
    </article>
  );
}

export function PodCardSkeleton() {
  return (
    <div className="pod-card" aria-hidden="true">
      <span className="skeleton" style={{ height: 12, width: 90 }} />
      <span className="skeleton" style={{ height: 20, width: "70%" }} />
      <span className="skeleton" style={{ height: 14 }} />
      <span className="skeleton" style={{ height: 14, width: "80%" }} />
      <span className="skeleton" style={{ height: 22, width: 120, borderRadius: 99 }} />
    </div>
  );
}
