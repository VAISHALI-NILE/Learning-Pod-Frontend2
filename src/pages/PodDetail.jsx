import { useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarClock, CalendarPlus, Copy, Lock, Globe, ShieldCheck, Target, Users, History } from "lucide-react";
import { api, qs } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useDocumentTitle } from "../lib/hooks";
import { Alert, AvatarStack, Button, Chip, EmptyState, ErrorState, Peas, Skeleton } from "../components/ui/primitives";
import { Tabs, TabPanel } from "../components/ui/Tabs";
import { useToast } from "../components/ui/Toast";
import { MembershipActions } from "../components/pods/MembershipActions";
import { SessionCard, SessionFormDialog, SessionSkeleton } from "../components/pods/Sessions";
import { Discussion } from "../components/pods/Discussion";
import { Resources } from "../components/pods/Resources";
import { Manage, Members } from "../components/pods/Manage";

function SessionsPanel({ pod, isMember, canSchedule }) {
  const { user } = useAuth();
  const [scope, setScope] = useState("upcoming");
  const [open, setOpen] = useState(false);
  const q = useQuery({ queryKey: ["sessions", pod.id, scope], queryFn: () => api.get(`/api/pods/${pod.id}/sessions${qs({ scope })}`) });
  return (
    <div className="stack">
      <div className="row-wrap">
        <div className="segmented" role="radiogroup" aria-label="Which sessions">
          <button role="radio" aria-checked={scope === "upcoming"} onClick={() => setScope("upcoming")}>Upcoming</button>
          <button role="radio" aria-checked={scope === "past"} onClick={() => setScope("past")}><History size={15} aria-hidden="true" /> Past</button>
        </div>
        <div className="spacer" />
        {canSchedule && <Button variant="primary" icon={CalendarPlus} onClick={() => setOpen(true)}>Schedule session</Button>}
      </div>
      {q.isLoading ? <div className="stack"><SessionSkeleton /><SessionSkeleton /></div> : q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : q.data.items.length === 0 ? (
        <EmptyState compact icon={CalendarClock} title={scope === "upcoming" ? "No upcoming sessions" : "No past sessions yet"}
          action={canSchedule && scope === "upcoming" ? <Button onClick={() => setOpen(true)}>Schedule the next one</Button> : null}>
          {scope === "upcoming" ? (isMember ? "Regular sessions are what keep a pod going. Pick a time that works for most people." : "Join the pod to take part in sessions.") : "Sessions you've had together will appear here."}
        </EmptyState>
      ) : (
        <div className="stack">
          {q.data.items.map((s) => <SessionCard key={s.id} session={s} isMember={isMember}
            canManage={pod.membership === "owner" || s.created_by?.id === user.id} />)}
        </div>
      )}
      {open && <SessionFormDialog open onClose={() => setOpen(false)} podId={pod.id} />}
    </div>
  );
}

function Overview({ pod, isMember, onTab }) {
  const toast = useToast();
  const next = useQuery({ queryKey: ["sessions", pod.id, "upcoming"], queryFn: () => api.get(`/api/pods/${pod.id}/sessions?scope=upcoming`) });
  const upcoming = next.data?.items.filter((s) => s.status === "scheduled") || [];
  return (
    <div className="overview-grid">
      <div className="stack">
        <section className="card card-pad">
          <h2 className="h-card">About this pod</h2>
          <p className="pre-wrap" style={{ marginTop: 8 }}>{pod.description}</p>
          {pod.tags.length > 0 && <div className="row-wrap" style={{ marginTop: 16 }}>{pod.tags.map((t) => <Link key={t} to={`/discover?tag=${encodeURIComponent(t)}`} className="chip">#{t}</Link>)}</div>}
        </section>
        {pod.goals.length > 0 && (
          <section className="card card-pad">
            <h2 className="h-card"><Target size={18} aria-hidden="true" style={{ verticalAlign: -3, marginRight: 6 }} />Pod goals</h2>
            <ul className="list" style={{ marginTop: 8 }}>{pod.goals.map((g, i) => <li key={i} className="list-item"><span className="goal-bullet" aria-hidden="true" />{g}</li>)}</ul>
          </section>
        )}
        <section>
          <div className="section-head"><h2>Next session</h2>{upcoming.length > 1 && <button className="link-btn small" onClick={() => onTab("sessions")}>All {upcoming.length} sessions</button>}</div>
          {next.isLoading ? <SessionSkeleton /> : upcoming.length ? <SessionCard session={upcoming[0]} isMember={isMember} canManage={false} /> : (
            <EmptyState compact icon={CalendarClock} title="Nothing scheduled yet">{isMember ? "Head to Sessions to plan one." : "The pod hasn't scheduled its next session."}</EmptyState>
          )}
        </section>
      </div>
      <aside className="stack">
        <section className="card card-pad stack-sm">
          <h2 className="h-card">Details</h2>
          <dl className="details">
            <div><dt><Users aria-hidden="true" /> Members</dt><dd><Peas count={pod.member_count} max={pod.max_members} /></dd></div>
            {pod.schedule && <div><dt><CalendarClock aria-hidden="true" /> Usually meets</dt><dd>{pod.schedule}</dd></div>}
            <div><dt>{pod.is_public ? <Globe aria-hidden="true" /> : <Lock aria-hidden="true" />} Visibility</dt><dd>{pod.is_public ? "Public" : "Private, invite only"}</dd></div>
            {pod.is_public && <div><dt><ShieldCheck aria-hidden="true" /> Joining</dt><dd>{pod.join_policy === "open" ? "Open to everyone" : "Owner approves requests"}</dd></div>}
          </dl>
        </section>
        {isMember && (
          <section className="card card-pad stack-sm">
            <div className="row"><h2 className="h-card" style={{ flex: 1 }}>Members</h2><button className="link-btn small" onClick={() => onTab("members")}>See all</button></div>
            <AvatarStack users={pod.members} max={8} size={32} />
          </section>
        )}
        {pod.invite_code && (
          <section className="card card-pad stack-sm">
            <h2 className="h-card">Invite classmates</h2>
            <p className="small muted">Share this link. Anyone with it can join.</p>
            <Button icon={Copy} onClick={async () => {
              try { await navigator.clipboard.writeText(`${window.location.origin}/join/${pod.invite_code}`); toast.success("Invite link copied."); }
              catch { toast.error("Couldn't copy. Find the link under Manage."); }
            }}>Copy invite link</Button>
          </section>
        )}
      </aside>
    </div>
  );
}

export default function PodDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "overview";
  const setTab = (t) => setParams(t === "overview" ? {} : { tab: t }, { replace: true });
  const q = useQuery({ queryKey: ["pod", id], queryFn: () => api.get(`/api/pods/${id}`), select: (d) => d.pod });
  const pod = q.data;
  useDocumentTitle(pod?.name || "Pod");

  if (q.isLoading) {
    return <div className="page"><Skeleton h={14} w={120} /><Skeleton h={36} w="50%" /><Skeleton h={18} w="70%" /><div style={{ height: 24 }} /><Skeleton h={200} /></div>;
  }
  if (q.isError) {
    return (
      <div className="page">
        <ErrorState error={q.error} onRetry={q.refetch} title="We couldn't open this pod" />
        {q.error.status === 404 && <p className="small muted" style={{ textAlign: "center" }}>It may be private, or it was deleted. <Link to="/discover">Discover other pods</Link></p>}
      </div>
    );
  }

  const isMember = pod.membership === "owner" || pod.membership === "member";
  const tabs = [
    { value: "overview", label: "Overview" },
    { value: "sessions", label: "Sessions" },
    ...(isMember ? [{ value: "discussion", label: "Discussion" }, { value: "resources", label: "Resources" }, { value: "members", label: "Members" }] : []),
    ...(pod.membership === "owner" ? [{ value: "manage", label: "Manage", badge: (pod.pending_request_count || 0) + (pod.open_report_count || 0) }] : []),
  ];
  const current = tabs.some((t) => t.value === tab) ? tab : "overview";

  return (
    <div className="page">
      <Link to="/dashboard" className="back-link small"><ArrowLeft size={15} aria-hidden="true" /> Home</Link>
      <header className="pod-hero">
        <div style={{ minWidth: 0 }}>
          <div className="row-wrap">
            {pod.subject && <span className="eyebrow">{pod.subject}</span>}
            {!pod.is_public && <Chip icon={Lock}>Private</Chip>}
          </div>
          <h1>{pod.name}</h1>
          <p className="muted small">
            Started by {pod.owner ? <Link to={`/u/${pod.owner.id}`}>{pod.owner.name}</Link> : "a student"} · {pod.member_count} of {pod.max_members} members
          </p>
        </div>
        <div className="pod-hero-actions"><MembershipActions pod={pod} onManage={() => setTab("manage")} /></div>
      </header>

      {location.state?.created && current === "overview" && (
        <Alert tone="success">Your pod is ready. Next: <button className="link-btn" onClick={() => setTab("sessions")}>schedule a first session</button>{pod.invite_code && <> or <button className="link-btn" onClick={() => setTab("manage")}>share your invite link</button></>}.</Alert>
      )}
      {!isMember && pod.membership !== "requested" && pod.membership !== "invited" && (
        <Alert tone="info">You're viewing a preview. {pod.join_policy === "open" ? "Join" : "Request to join"} to see the discussion, resources and session details.</Alert>
      )}

      <Tabs tabs={tabs} value={current} onChange={setTab} label="Pod sections" />
      <TabPanel value="overview" current={current}><Overview pod={pod} isMember={isMember} onTab={setTab} /></TabPanel>
      <TabPanel value="sessions" current={current}><SessionsPanel pod={pod} isMember={isMember} canSchedule={isMember} /></TabPanel>
      {isMember && <TabPanel value="discussion" current={current}><Discussion pod={pod} /></TabPanel>}
      {isMember && <TabPanel value="resources" current={current}><Resources pod={pod} /></TabPanel>}
      {isMember && <TabPanel value="members" current={current}><Members pod={pod} /></TabPanel>}
      {pod.membership === "owner" && <TabPanel value="manage" current={current}><Manage pod={pod} /></TabPanel>}
    </div>
  );
}
