import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, CheckCircle2, Clock, MapPin, MoreHorizontal, Pencil, Users, XCircle, Link2 } from "lucide-react";
import { api } from "../../lib/api";
import { formatDay, formatTime, fromLocalInput, sessionPhase, timeZoneLabel, toLocalInput, userTimeZone } from "../../lib/format";
import { Alert, AvatarStack, Button, Chip, TextField } from "../ui/primitives";
import { ConfirmDialog, Dialog } from "../ui/Dialog";
import { useToast } from "../ui/Toast";
import { useOnClickOutside } from "../../lib/hooks";

function invalidateSessions(qc, podId) {
  qc.invalidateQueries({ queryKey: ["sessions"] });
  qc.invalidateQueries({ queryKey: ["dashboard"] });
  if (podId) qc.invalidateQueries({ queryKey: ["pod", podId] });
}

function defaultStart() {
  const d = new Date(Date.now() + 24 * 3600000);
  d.setMinutes(0, 0, 0);
  d.setHours(18);
  return toLocalInput(d);
}

export function SessionFormDialog({ open, onClose, podId, session }) {
  const editing = Boolean(session);
  const qc = useQueryClient();
  const toast = useToast();
  const [v, setV] = useState(() => editing
    ? { title: session.title, topic: session.topic, description: session.description, starts_at: toLocalInput(session.starts_at), duration_minutes: session.duration_minutes, location: session.location }
    : { title: "", topic: "", description: "", starts_at: defaultStart(), duration_minutes: 60, location: "" });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: (body) => editing ? api.patch(`/api/sessions/${session.id}`, body) : api.post(`/api/pods/${podId}/sessions`, body),
    onSuccess: () => {
      toast.success(editing ? "Session updated." : "Session scheduled. Members have been notified.");
      invalidateSessions(qc, podId);
      onClose();
    },
    onError: (e) => setErrors({ ...e.fields, _: e.message }),
  });

  const submit = (e) => {
    e.preventDefault();
    const found = {};
    if (v.title.trim().length < 3) found.title = "Give the session a title";
    const iso = fromLocalInput(v.starts_at);
    if (!iso) found.starts_at = "Pick a valid date and time";
    else if (new Date(iso).getTime() < Date.now()) found.starts_at = "Choose a time in the future";
    const dur = Number(v.duration_minutes);
    if (!(dur >= 15 && dur <= 480)) found.duration_minutes = "Between 15 minutes and 8 hours";
    setErrors(found);
    if (Object.keys(found).length) return;
    save.mutate({ ...v, starts_at: iso, duration_minutes: dur });
  };

  return (
    <Dialog open={open} onClose={onClose} title={editing ? "Edit session" : "Schedule a study session"}
      description={`Times are in your time zone (${userTimeZone()}). Members see them in theirs.`}
      footer={<>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" type="submit" form="session-form" loading={save.isPending}>{editing ? "Save changes" : "Schedule session"}</Button>
      </>}>
      <form id="session-form" className="stack" onSubmit={submit} noValidate>
        {errors._ && !Object.keys(errors).some((k) => k !== "_") && <Alert tone="error">{errors._}</Alert>}
        <TextField label="Title" value={v.title} onChange={set("title")} maxLength={100} error={errors.title} placeholder="e.g. Past paper sprint: 2023 Q1 to Q5" />
        <div className="form-grid">
          <TextField label="Date and time" type="datetime-local" value={v.starts_at} onChange={set("starts_at")} error={errors.starts_at} />
          <TextField label="Duration (minutes)" type="number" min={15} max={480} step={15} value={v.duration_minutes} onChange={set("duration_minutes")} error={errors.duration_minutes} />
        </div>
        <TextField label="Topic" optional value={v.topic} onChange={set("topic")} maxLength={80} placeholder="e.g. Chapter 6: Integration by parts" error={errors.topic} />
        <TextField label="Where" optional value={v.location} onChange={set("location")} maxLength={300} error={errors.location}
          placeholder="Library room 2B, or a meeting link" hint="Only pod members can see this." />
        <TextField label="Plan for the session" optional multiline rows={3} value={v.description} onChange={set("description")} maxLength={1000} error={errors.description}
          placeholder="What to prepare, how you'll split the time…" />
      </form>
    </Dialog>
  );
}

const PHASE = {
  live: { label: "Happening now", tone: "green" },
  soon: { label: "Starting soon", tone: "accent" },
  wrapup: { label: "Just ended", tone: undefined },
  cancelled: { label: "Cancelled", tone: "danger" },
  past: { label: "Past", tone: undefined },
};

export function SessionCard({ session, canManage, isMember = true, showPod }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [note, setNote] = useState("");
  const [menu, setMenu] = useState(false);
  const menuRef = useOnClickOutside(() => setMenu(false));
  const phase = sessionPhase(session);
  const podId = session.pod?.id;

  const act = useMutation({
    mutationFn: ({ path, method = "post", body }) => api[method](path, body),
    onSuccess: (_d, vars) => { if (vars.success) toast.success(vars.success); invalidateSessions(qc, podId); },
    onError: (e) => toast.error(e.message),
  });

  const start = new Date(session.starts_at);
  const canCheckIn = isMember && ["soon", "live", "wrapup"].includes(phase) && !session.checked_in;
  const active = phase !== "cancelled" && phase !== "past";
  const p = PHASE[phase];

  return (
    <article className={`session-card ${phase}`}>
      <div className="session-date" aria-hidden="true">
        <span className="session-month">{start.toLocaleString(undefined, { month: "short" })}</span>
        <span className="session-day">{start.getDate()}</span>
      </div>
      <div className="session-body">
        <div className="row-wrap">
          {p && <Chip tone={p.tone}>{p.label}</Chip>}
          {showPod && session.pod?.name && <Link to={`/pods/${podId}`} className="chip chip-outline">{session.pod.name}</Link>}
          {session.topic && <span className="xs muted">{session.topic}</span>}
        </div>
        <h3 className="session-title">{session.title}</h3>
        <p className="session-meta">
          <span><Clock aria-hidden="true" /> {formatDay(session.starts_at)}, {formatTime(session.starts_at)} to {formatTime(session.ends_at)} <span className="muted">{timeZoneLabel(session.starts_at)}</span></span>
          {session.location && (
            /^https?:\/\//.test(session.location)
              ? <a href={session.location} target="_blank" rel="noopener noreferrer nofollow"><Link2 aria-hidden="true" /> Meeting link</a>
              : <span><MapPin aria-hidden="true" /> {session.location}</span>
          )}
        </p>
        {session.description && <p className="small muted clamp-3 pre-wrap">{session.description}</p>}
        <div className="session-foot">
          <span className="row" style={{ gap: 8 }}>
            {session.attendees?.length > 0 && <AvatarStack users={session.attendees} max={5} size={24} />}
            <span className="xs muted"><Users size={13} aria-hidden="true" style={{ verticalAlign: -2 }} /> {session.attendee_count} going{session.checkin_count ? ` · ${session.checkin_count} checked in` : ""}</span>
          </span>
          <div className="spacer" />
          {isMember && active && !canCheckIn && (
            session.going
              ? <Button size="sm" variant="soft" icon={CheckCircle2} loading={act.isPending} onClick={() => act.mutate({ path: `/api/sessions/${session.id}/attend`, method: "del" })} aria-label="You're going. Click to change.">Going</Button>
              : <Button size="sm" variant="primary" icon={CalendarPlus} loading={act.isPending} onClick={() => act.mutate({ path: `/api/sessions/${session.id}/attend`, success: "You're going. See you there!" })}>I'm going</Button>
          )}
          {canCheckIn && <Button size="sm" variant="primary" icon={CheckCircle2} onClick={() => setCheckinOpen(true)}>Check in</Button>}
          {session.checked_in && <Chip tone="green" icon={CheckCircle2}>Checked in</Chip>}
          {canManage && active && (
            <div className="user-menu" ref={menuRef}>
              <button className="btn btn-ghost icon-btn" aria-label="Session options" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><MoreHorizontal /></button>
              {menu && (
                <div className="menu" role="menu">
                  <button role="menuitem" className="menu-item" onClick={() => { setMenu(false); setEditOpen(true); }}><Pencil /> Edit or reschedule</button>
                  <button role="menuitem" className="menu-item" onClick={() => { setMenu(false); setCancelOpen(true); }}><XCircle /> Cancel session</button>
                </div>
              )}
            </div>
          )}
        </div>
        {session.checkins?.length > 0 && (
          <details className="checkins">
            <summary className="xs">Check-in notes ({session.checkins.length})</summary>
            <ul className="list">
              {session.checkins.map((c) => (
                <li key={c.user.id} className="list-item small"><strong>{c.user.first_name}</strong><span className="muted">{c.note || "Checked in"}</span></li>
              ))}
            </ul>
          </details>
        )}
      </div>
      {editOpen && <SessionFormDialog open onClose={() => setEditOpen(false)} podId={podId} session={session} />}
      <ConfirmDialog open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this session?" confirmLabel="Cancel session"
        onConfirm={() => act.mutateAsync({ path: `/api/sessions/${session.id}/cancel`, success: "Session cancelled. Attendees were notified." })}>
        Everyone who said they're going will be notified. This can't be undone.
      </ConfirmDialog>
      <Dialog open={checkinOpen} onClose={() => setCheckinOpen(false)} title="Check in" size="sm"
        description="Checking in records this session in your learning activity."
        footer={<>
          <Button onClick={() => setCheckinOpen(false)}>Cancel</Button>
          <Button variant="primary" loading={act.isPending} onClick={() => act.mutate(
            { path: `/api/sessions/${session.id}/checkin`, body: { note }, success: "Checked in. Nice work!" },
            { onSuccess: () => { setCheckinOpen(false); setNote(""); } },
          )}>Check in</Button>
        </>}>
        <TextField label="What are you working on?" optional multiline rows={3} maxLength={280} value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Finished problems 1 to 5, stuck on 6" />
      </Dialog>
    </article>
  );
}

export function SessionSkeleton() {
  return (
    <div className="session-card" aria-hidden="true">
      <span className="skeleton" style={{ width: 52, height: 56, borderRadius: 12 }} />
      <div className="session-body stack-sm" style={{ flex: 1 }}>
        <span className="skeleton" style={{ height: 18, width: "60%" }} />
        <span className="skeleton" style={{ height: 14, width: "40%" }} />
      </div>
    </div>
  );
}
