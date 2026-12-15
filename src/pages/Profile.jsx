import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CalendarCheck, GraduationCap, Pencil, School, UserPlus, Users } from "lucide-react";
import { api } from "../lib/api";
import { useDocumentTitle } from "../lib/hooks";
import { formatDate, relativeTime } from "../lib/format";
import { levelLabel } from "../lib/constants";
import { Alert, Avatar, Button, Chip, EmptyState, ErrorState, SelectField, Skeleton } from "../components/ui/primitives";
import { Dialog } from "../components/ui/Dialog";
import { useToast } from "../components/ui/Toast";
import { PodCard } from "../components/pods/PodCard";

function InviteDialog({ open, onClose, student }) {
  const toast = useToast();
  const [podId, setPodId] = useState("");
  const [error, setError] = useState("");
  const mine = useQuery({ queryKey: ["my-pods"], queryFn: () => api.get("/api/me/pods"), enabled: open });
  const owned = (mine.data?.items || []).filter((p) => p.membership === "owner");
  const invite = useMutation({
    mutationFn: () => api.post(`/api/pods/${podId}/invites`, { user_id: student.id }),
    onSuccess: (d) => { toast.success(d.message); setPodId(""); onClose(); },
    onError: (e) => setError(e.message),
  });
  return (
    <Dialog open={open} onClose={onClose} title={`Invite ${student.first_name} to a pod`} size="sm"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!podId} loading={invite.isPending} onClick={() => invite.mutate()}>Send invite</Button></>}>
      {mine.isLoading ? <Skeleton h={44} /> : owned.length === 0 ? (
        <Alert tone="info">You can invite people to pods you own. <Link to="/pods/new">Start a pod</Link> first.</Alert>
      ) : (
        <SelectField label="Pod" value={podId} onChange={(e) => { setPodId(e.target.value); setError(""); }} error={error}
          hint={`${student.first_name} gets a notification and can accept or decline.`}>
          <option value="">Choose one of your pods…</option>
          {owned.map((p) => <option key={p.id} value={p.id} disabled={p.member_count >= p.max_members}>{p.name}{p.member_count >= p.max_members ? " (full)" : ""}</option>)}
        </SelectField>
      )}
    </Dialog>
  );
}

export default function Profile() {
  const { id } = useParams();
  const [invite, setInvite] = useState(false);
  const q = useQuery({ queryKey: ["profile", id], queryFn: () => api.get(`/api/users/${id}`) });
  useDocumentTitle(q.data?.user.name || "Profile");
  if (q.isLoading) return <div className="page narrow"><div className="row"><Skeleton h={96} w={96} r="50%" /><div className="stack-sm" style={{ flex: 1 }}><Skeleton h={28} w="50%" /><Skeleton w="30%" /></div></div></div>;
  if (q.isError) return <div className="page narrow"><ErrorState error={q.error} onRetry={q.refetch} title="We couldn't load this profile" /></div>;
  const { user, is_self, created_pods, joined_pods, stats, activity } = q.data;
  return (
    <div className="page narrow">
      <header className="profile-head card card-pad">
        <Avatar user={user} size={96} />
        <div className="profile-id">
          <h1>{user.name}</h1>
          <p className="row-wrap small muted">
            {user.academic_level && <span><GraduationCap size={15} aria-hidden="true" style={{ verticalAlign: -3 }} /> {levelLabel(user.academic_level)}</span>}
            {user.institution && <span><School size={15} aria-hidden="true" style={{ verticalAlign: -3 }} /> {user.institution}</span>}
            <span>Joined {formatDate(user.joined_at || user.created_at)}</span>
          </p>
          {user.bio && <p className="pre-wrap" style={{ marginTop: 8 }}>{user.bio}</p>}
          {user.interests?.length > 0 && <div className="row-wrap" style={{ marginTop: 12 }}>{user.interests.map((i) => <Chip key={i} tone="accent">{i}</Chip>)}</div>}
        </div>
        <div className="profile-actions">
          {is_self ? <Button icon={Pencil} to="/settings">Edit profile</Button> : <Button variant="primary" icon={UserPlus} onClick={() => setInvite(true)}>Invite to pod</Button>}
        </div>
      </header>

      <div className="stat-row">
        <div className="stat"><Users aria-hidden="true" /><strong>{stats.pods}</strong><span className="xs muted">{stats.pods === 1 ? "pod" : "pods"}</span></div>
        <div className="stat"><CalendarCheck aria-hidden="true" /><strong>{stats.sessions_attended}</strong><span className="xs muted">sessions attended</span></div>
      </div>

      {is_self && !user.discoverable && <Alert tone="info">Your profile is hidden from the student directory. Only people in your pods can see it. <Link to="/settings">Change this</Link></Alert>}

      <section className="stack">
        <h2>Pods {is_self ? "you" : user.first_name} started</h2>
        {created_pods.length ? <div className="pod-grid">{created_pods.map((p) => <PodCard key={p.id} pod={p} compact />)}</div> : <p className="small muted">None yet.</p>}
      </section>
      <section className="stack">
        <h2>Member of</h2>
        {joined_pods.length ? <div className="pod-grid">{joined_pods.map((p) => <PodCard key={p.id} pod={p} compact />)}</div> : <p className="small muted">No other pods{is_self ? "" : " you can see"}.</p>}
      </section>
      <section className="card card-pad">
        <h2 className="h-card">Recent learning activity</h2>
        {activity.length === 0 ? <EmptyState compact title="No activity yet">Attended sessions and shared resources will show here.</EmptyState> : (
          <ul className="list" style={{ marginTop: 8 }}>
            {activity.map((a) => (
              <li key={a.id} className="list-item small">
                <span style={{ flex: 1 }}>{a.label}{a.pod && a.type !== "created_pod" && a.type !== "joined_pod" ? <> · <Link to={`/pods/${a.pod.id}`}>{a.pod.name}</Link></> : null}</span>
                <time className="xs muted" dateTime={a.created_at}>{relativeTime(a.created_at)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
      {!is_self && <InviteDialog open={invite} onClose={() => setInvite(false)} student={user} />}
    </div>
  );
}
