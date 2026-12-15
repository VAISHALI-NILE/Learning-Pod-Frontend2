import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Check, CheckCircle2, Circle, Compass, Inbox, KeyRound, Plus, Sparkles, Target, Trash2, X } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useDocumentTitle } from "../lib/hooks";
import { relativeTime } from "../lib/format";
import { Alert, Avatar, Button, EmptyState, ErrorState, Skeleton, TextField } from "../components/ui/primitives";
import { Dialog } from "../components/ui/Dialog";
import { useToast } from "../components/ui/Toast";
import { PodCard, PodCardSkeleton } from "../components/pods/PodCard";
import { SessionCard, SessionSkeleton } from "../components/pods/Sessions";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function JoinCodeDialog({ open, onClose }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const join = useMutation({
    mutationFn: () => api.post("/api/pods/join-by-code", { code: code.trim().split("/").pop() }),
    onSuccess: (d) => { toast.success(d.message); qc.invalidateQueries(); onClose(); navigate(`/pods/${d.pod_id}`); },
    onError: (e) => setError(e.message),
  });
  return (
    <Dialog open={open} onClose={onClose} title="Join with an invite" size="sm" description="Paste the invite link or code a pod owner shared with you."
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={join.isPending} disabled={!code.trim()} onClick={() => join.mutate()}>Join pod</Button></>}>
      <form onSubmit={(e) => { e.preventDefault(); if (code.trim()) join.mutate(); }}>
        <TextField label="Invite link or code" value={code} onChange={(e) => { setCode(e.target.value); setError(""); }} error={error} autoComplete="off" placeholder="e.g. h3Kq9xA_2m" />
      </form>
    </Dialog>
  );
}

function Goals({ initial }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const q = useQuery({ queryKey: ["goals"], queryFn: () => api.get("/api/goals"), initialData: initial ? { items: initial } : undefined, staleTime: 0 });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["goals"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); };
  const add = useMutation({ mutationFn: () => api.post("/api/goals", { title }), onSuccess: () => { setTitle(""); refresh(); }, onError: (e) => toast.error(e.message) });
  const toggle = useMutation({ mutationFn: (g) => api.patch(`/api/goals/${g.id}`, { done: !g.done }), onSuccess: (d) => { if (d.goal.done) toast.success("Goal completed. Nice!"); refresh(); }, onError: (e) => toast.error(e.message) });
  const del = useMutation({ mutationFn: (g) => api.del(`/api/goals/${g.id}`), onSuccess: refresh, onError: (e) => toast.error(e.message) });
  const items = (q.data?.items || []).filter((g) => !g.done || Date.now() - new Date(g.done_at).getTime() < 86400000).slice(0, 6);
  return (
    <section className="card card-pad" aria-labelledby="goals-h">
      <div className="card-head"><h2 id="goals-h"><Target size={18} aria-hidden="true" style={{ verticalAlign: -3, marginRight: 6 }} />Study goals</h2></div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (title.trim()) add.mutate(); }}>
        <label htmlFor="goal-input" className="sr-only">New goal</label>
        <input id="goal-input" className="input" value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} placeholder="Add a goal, e.g. Finish chapter 4" />
        <Button type="submit" icon={Plus} loading={add.isPending} disabled={!title.trim()} aria-label="Add goal" />
      </form>
      {items.length === 0 ? <p className="small muted" style={{ marginTop: 12 }}>Set a small, concrete goal for this week. Ticking it off feels good.</p> : (
        <ul className="list goals" style={{ marginTop: 8 }}>
          {items.map((g) => (
            <li key={g.id} className={`list-item goal ${g.done ? "done" : ""}`}>
              <button className="goal-check" aria-label={g.done ? `Mark "${g.title}" as not done` : `Mark "${g.title}" as done`} aria-pressed={g.done} onClick={() => toggle.mutate(g)}>
                {g.done ? <CheckCircle2 aria-hidden="true" /> : <Circle aria-hidden="true" />}
              </button>
              <span className="goal-title">{g.title}</span>
              <button className="btn btn-ghost icon-btn goal-del" aria-label={`Delete goal "${g.title}"`} onClick={() => del.mutate(g)}><Trash2 /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Invites({ invites }) {
  const qc = useQueryClient();
  const toast = useToast();
  const decide = useMutation({
    mutationFn: ({ id, decision }) => api.post(`/api/invites/${id}/${decision}`),
    onSuccess: (d) => { toast.success(d.message); qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <section className="card card-pad invites" aria-labelledby="inv-h">
      <h2 id="inv-h" className="h-card">Pod invitations</h2>
      <ul className="list">
        {invites.map((i) => (
          <li key={i.id} className="list-item">
            <Avatar user={i.invited_by} size={36} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="small"><strong>{i.invited_by?.first_name || "Someone"}</strong> invited you to <Link to={`/pods/${i.pod.id}`}>{i.pod.name}</Link></p>
              <p className="xs muted">{[i.pod.subject, `${i.pod.member_count} members`].filter(Boolean).join(" · ")}</p>
            </div>
            <Button size="sm" variant="ghost" icon={X} disabled={decide.isPending} onClick={() => decide.mutate({ id: i.id, decision: "decline" })}>Decline</Button>
            <Button size="sm" variant="primary" icon={Check} disabled={decide.isPending} onClick={() => decide.mutate({ id: i.id, decision: "accept" })}>Join</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const ACTIVITY_ICON = { attended_session: CheckCircle2, created_pod: Sparkles, joined_pod: Plus, scheduled_session: CalendarDays, shared_resource: Inbox, posted: Inbox, completed_goal: Target };

export default function Dashboard() {
  useDocumentTitle("Home");
  const { user } = useAuth();
  const [joinOpen, setJoinOpen] = useState(false);
  const q = useQuery({ queryKey: ["dashboard"], queryFn: () => api.get("/api/dashboard") });
  const d = q.data;

  return (
    <div className="page">
      <header className="dash-hero">
        <div>
          <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
          <h1>{greeting()}, {user.first_name}</h1>
          {d && (
            <p className="muted">
              {d.upcoming_sessions.length
                ? `You have ${d.upcoming_sessions.length} upcoming ${d.upcoming_sessions.length === 1 ? "session" : "sessions"}.`
                : d.pods.length ? "No sessions scheduled yet. Plan one with your pod." : "Let's find you a study pod."}
              {d.sessions_attended_this_week > 0 && ` You've studied in ${d.sessions_attended_this_week} ${d.sessions_attended_this_week === 1 ? "session" : "sessions"} this week.`}
            </p>
          )}
        </div>
        <div className="row-wrap">
          <Button icon={KeyRound} onClick={() => setJoinOpen(true)}>Join with code</Button>
          <Button variant="primary" icon={Plus} to="/pods/new">New pod</Button>
        </div>
      </header>

      {!user.onboarded && (
        <Alert tone="info">Complete your profile so we can suggest pods that match your subjects. <Link to="/onboarding">Finish setup</Link></Alert>
      )}

      {q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : (
        <div className="dash-grid">
          <div className="stack-lg">
            {d?.invites?.length > 0 && <Invites invites={d.invites} />}
            {d?.pending_requests_to_review > 0 && (
              <Alert tone="warn">{d.pending_requests_to_review} {d.pending_requests_to_review === 1 ? "student is" : "students are"} waiting to join your pods. Open a pod and go to <strong>Manage</strong> to review.</Alert>
            )}

            <section aria-labelledby="up-h">
              <div className="section-head"><h2 id="up-h">Upcoming sessions</h2><Link to="/schedule" className="small">Full schedule</Link></div>
              {q.isLoading ? <div className="stack"><SessionSkeleton /><SessionSkeleton /></div> : d.upcoming_sessions.length === 0 ? (
                <EmptyState compact icon={CalendarDays} title="Nothing scheduled">
                  {d.pods.length ? "Open one of your pods and schedule a session. Members are notified automatically." : "Join a pod to see its study sessions here."}
                </EmptyState>
              ) : (
                <div className="stack">{d.upcoming_sessions.map((s) => <SessionCard key={s.id} session={s} showPod />)}</div>
              )}
            </section>

            <section aria-labelledby="pods-h">
              <div className="section-head"><h2 id="pods-h">My pods</h2>{d?.pods.length > 0 && <span className="small muted">{d.pods.length} total</span>}</div>
              {q.isLoading ? <div className="pod-grid"><PodCardSkeleton /><PodCardSkeleton /></div> : d.pods.length === 0 ? (
                <EmptyState icon={Compass} title="You're not in any pods yet"
                  action={<div className="row-wrap" style={{ justifyContent: "center" }}><Button variant="primary" to="/discover">Discover pods</Button><Button to="/pods/new">Start a pod</Button></div>}>
                  Pods are small study groups. Join one for a course you're taking, or start your own and invite classmates.
                </EmptyState>
              ) : (
                <div className="pod-grid">{d.pods.map((p) => <PodCard key={p.id} pod={p} compact />)}</div>
              )}
            </section>
          </div>

          <aside className="stack-lg">
            <Goals initial={d?.open_goals} />
            {d?.suggested_pods?.length > 0 && (
              <section className="card card-pad" aria-labelledby="sug-h">
                <div className="card-head"><h2 id="sug-h">Pods you might like</h2><Link to="/discover" className="small">See all</Link></div>
                <ul className="list">
                  {d.suggested_pods.map((p) => (
                    <li key={p.id} className="list-item">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Link to={`/pods/${p.id}`} className="member-name">{p.name}</Link>
                        <p className="xs muted">{[p.subject, `${p.member_count}/${p.max_members} members`].filter(Boolean).join(" · ")}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="card card-pad" aria-labelledby="act-h">
              <h2 id="act-h" className="h-card">Recent activity</h2>
              {q.isLoading ? <div className="stack-sm" style={{ marginTop: 12 }}><Skeleton /><Skeleton /><Skeleton w="70%" /></div> : d.activity.length === 0 ? (
                <p className="small muted" style={{ marginTop: 8 }}>Your study activity (sessions attended, resources shared, goals completed) will show up here.</p>
              ) : (
                <ul className="list activity" style={{ marginTop: 8 }}>
                  {d.activity.map((a) => {
                    const Icon = ACTIVITY_ICON[a.type] || Circle;
                    return (
                      <li key={a.id} className="list-item small">
                        <span className="activity-icon"><Icon aria-hidden="true" /></span>
                        <span style={{ flex: 1 }}>{a.label}{a.pod && a.type !== "created_pod" && a.type !== "joined_pod" && <> · <Link to={`/pods/${a.pod.id}`}>{a.pod.name}</Link></>}</span>
                        <time className="xs muted" dateTime={a.created_at}>{relativeTime(a.created_at)}</time>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </aside>
        </div>
      )}
      <JoinCodeDialog open={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  );
}
