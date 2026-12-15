import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Crown, Flag, RefreshCw, Trash2, UserMinus, X, Inbox } from "lucide-react";
import { api } from "../../lib/api";
import { formatDate, relativeTime } from "../../lib/format";
import { levelLabel } from "../../lib/constants";
import { Alert, Avatar, Button, Chip, EmptyState, ErrorState, Skeleton, TextField } from "../ui/primitives";
import { ConfirmDialog, Dialog } from "../ui/Dialog";
import { useToast } from "../ui/Toast";
import { PodForm } from "./PodForm";

function useRefreshPod(podId) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["pod", podId] });
    qc.invalidateQueries({ queryKey: ["requests", podId] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
    qc.invalidateQueries({ queryKey: ["pods"] });
  };
}

export function Members({ pod }) {
  const toast = useToast();
  const refresh = useRefreshPod(pod.id);
  const [removing, setRemoving] = useState(null);
  const isOwner = pod.membership === "owner";
  const remove = useMutation({
    mutationFn: (id) => api.del(`/api/pods/${pod.id}/members/${id}`),
    onSuccess: (d) => { toast.success(d.message); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="card card-pad">
      <div className="card-head">
        <h2>{pod.member_count} {pod.member_count === 1 ? "member" : "members"}</h2>
        <span className="xs muted">{pod.max_members - pod.member_count} spots left</span>
      </div>
      <ul className="list member-list">
        {pod.members.map((m) => (
          <li key={m.id} className="list-item">
            <Avatar user={m} size={40} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <Link to={`/u/${m.id}`} className="member-name">{m.name}</Link>
              <p className="xs muted">{m.is_owner ? "Started the pod" : `Joined ${formatDate(m.joined_at)}`}</p>
            </div>
            {m.is_owner && <Chip tone="accent" icon={Crown}>Owner</Chip>}
            {isOwner && !m.is_owner && (
              <Button size="sm" variant="danger-ghost" icon={UserMinus} onClick={() => setRemoving(m)}>Remove</Button>
            )}
          </li>
        ))}
      </ul>
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} title={`Remove ${removing?.first_name}?`} confirmLabel="Remove member"
        onConfirm={() => remove.mutateAsync(removing.id)}>
        They'll lose access to this pod's discussion, resources and sessions.
      </ConfirmDialog>
    </div>
  );
}

function Requests({ pod }) {
  const toast = useToast();
  const refresh = useRefreshPod(pod.id);
  const q = useQuery({ queryKey: ["requests", pod.id], queryFn: () => api.get(`/api/pods/${pod.id}/requests`) });
  const decide = useMutation({
    mutationFn: ({ id, decision }) => api.post(`/api/pods/${pod.id}/requests/${id}/${decision}`),
    onSuccess: (d) => { toast.success(d.message); refresh(); },
    onError: (e) => { toast.error(e.message); refresh(); },
  });
  return (
    <section className="card card-pad" aria-labelledby="req-h">
      <div className="card-head"><h2 id="req-h">Join requests</h2>{q.data?.items.length > 0 && <Chip tone="amber">{q.data.items.length} waiting</Chip>}</div>
      {q.isLoading ? <Skeleton h={56} /> : q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : q.data.items.length === 0 ? (
        <EmptyState compact icon={Inbox} title="No pending requests">
          {pod.is_public && pod.join_policy === "approval" ? "New requests will appear here." : pod.is_public ? "Your pod is open, so students join instantly." : "Private pods are joined with your invite link."}
        </EmptyState>
      ) : (
        <ul className="list">
          {q.data.items.map((r) => (
            <li key={r.id} className="list-item request-item">
              <Avatar user={r.user} size={40} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <Link to={`/u/${r.user.id}`} className="member-name">{r.user.name}</Link>
                <p className="xs muted">{[levelLabel(r.user.academic_level), r.user.institution].filter(Boolean).join(" · ") || "Student"} · {relativeTime(r.created_at)}</p>
                {r.message && <p className="small request-msg">“{r.message}”</p>}
              </div>
              <div className="row">
                <Button size="sm" variant="ghost" icon={X} disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, decision: "decline" })}>Decline</Button>
                <Button size="sm" variant="primary" icon={Check} disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, decision: "approve" })}>Approve</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function InviteLink({ pod }) {
  const toast = useToast();
  const refresh = useRefreshPod(pod.id);
  const [confirm, setConfirm] = useState(false);
  const link = `${window.location.origin}/join/${pod.invite_code}`;
  const regen = useMutation({
    mutationFn: () => api.post(`/api/pods/${pod.id}/invite-code`),
    onSuccess: () => { toast.success("New invite link created. The old one no longer works."); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast.success("Copied to clipboard."); }
    catch { toast.error("Couldn't copy. Select the text and copy it manually."); }
  };
  return (
    <section className="card card-pad stack-sm" aria-labelledby="inv-h">
      <h2 id="inv-h" className="h-card">Invite link</h2>
      <p className="small muted">Anyone with this link or code can join{pod.is_public && pod.join_policy === "approval" ? " without approval" : ""}. Share it only with people you want in the pod.</p>
      <div className="invite-box">
        <code className="invite-link">{link}</code>
        <Button size="sm" icon={Copy} onClick={() => copy(link)}>Copy link</Button>
      </div>
      <div className="row-wrap">
        <span className="small muted">Code: <code className="invite-code">{pod.invite_code}</code></span>
        <Button size="sm" variant="ghost" onClick={() => copy(pod.invite_code)}>Copy code</Button>
        <div className="spacer" />
        <Button size="sm" variant="ghost" icon={RefreshCw} loading={regen.isPending} onClick={() => setConfirm(true)}>Reset link</Button>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Reset invite link?" confirmLabel="Reset link" onConfirm={() => regen.mutateAsync()}>
        The current link and code will stop working. Existing members stay in the pod.
      </ConfirmDialog>
    </section>
  );
}

function Reports({ pod }) {
  const toast = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["reports", pod.id], queryFn: () => api.get(`/api/pods/${pod.id}/reports`) });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["reports", pod.id] }); qc.invalidateQueries({ queryKey: ["pod", pod.id] }); qc.invalidateQueries({ queryKey: ["posts", pod.id] }); qc.invalidateQueries({ queryKey: ["resources", pod.id] }); };
  const resolve = useMutation({ mutationFn: (id) => api.post(`/api/reports/${id}/resolve`), onSuccess: () => { toast.success("Report dismissed."); refresh(); }, onError: (e) => toast.error(e.message) });
  const remove = useMutation({
    mutationFn: (r) => api.del(r.target_type === "post" ? `/api/posts/${r.target_id}` : `/api/resources/${r.target_id}`),
    onSuccess: () => { toast.success("Content removed."); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  if (q.isLoading || q.isError || q.data.items.length === 0) return null;
  return (
    <section className="card card-pad" aria-labelledby="rep-h">
      <div className="card-head"><h2 id="rep-h">Reported content</h2><Chip tone="danger" icon={Flag}>{q.data.items.length}</Chip></div>
      <ul className="list">
        {q.data.items.map((r) => (
          <li key={r.id} className="list-item" style={{ alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              <p className="small"><strong>{r.target_type === "post" ? "Post" : "Resource"}</strong>{r.author ? ` by ${r.author.name}` : ""}: “{r.preview}”</p>
              <p className="xs muted">Reported by {r.reporter?.first_name || "a member"} {relativeTime(r.created_at)}: {r.reason}</p>
            </div>
            <div className="row">
              <Button size="sm" variant="ghost" onClick={() => resolve.mutate(r.id)}>Dismiss</Button>
              {r.preview !== "(already removed)" && <Button size="sm" variant="danger" icon={Trash2} onClick={() => remove.mutate(r)}>Remove</Button>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DeletePod({ pod }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const del = useMutation({
    mutationFn: () => api.del(`/api/pods/${pod.id}`),
    onSuccess: () => { toast.success("Pod deleted."); qc.invalidateQueries(); navigate("/dashboard", { replace: true }); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <section className="card card-pad danger-zone stack-sm" aria-labelledby="del-h">
      <h2 id="del-h" className="h-card">Delete pod</h2>
      <p className="small muted">Permanently deletes the pod with its sessions, discussion and shared files. This can't be undone.</p>
      <div><Button variant="danger-ghost" icon={Trash2} onClick={() => setOpen(true)}>Delete this pod</Button></div>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Delete ${pod.name}?`} size="sm"
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="danger" disabled={typed !== pod.name} loading={del.isPending} onClick={() => del.mutate()}>Delete forever</Button></>}>
        <div className="stack-sm">
          <Alert tone="warn">All {pod.member_count} members lose access immediately.</Alert>
          <TextField label={`Type “${pod.name}” to confirm`} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </div>
      </Dialog>
    </section>
  );
}

function EditPod({ pod }) {
  const toast = useToast();
  const refresh = useRefreshPod(pod.id);
  const [fields, setFields] = useState({});
  const save = useMutation({
    mutationFn: (body) => api.patch(`/api/pods/${pod.id}`, body),
    onSuccess: () => { toast.success("Pod updated."); setFields({}); refresh(); },
    onError: (e) => { setFields(e.fields || {}); toast.error(e.message); },
  });
  return (
    <PodForm key={pod.id} showPreview={false} submitLabel="Save changes" busy={save.isPending} serverFields={fields} minMembers={pod.member_count}
      initial={{ name: pod.name, description: pod.description, subject: pod.subject, tags: pod.tags, goals: pod.goals, max_members: pod.max_members, is_public: pod.is_public, join_policy: pod.join_policy, schedule: pod.schedule }}
      onSubmit={(v) => save.mutate(v)} />
  );
}

export function Manage({ pod }) {
  return (
    <div className="manage-grid">
      <div className="stack">
        <Requests pod={pod} />
        <Reports pod={pod} />
        <InviteLink pod={pod} />
        <DeletePod pod={pod} />
      </div>
      <div className="stack">
        <h2 className="form-section-title" style={{ marginTop: 4 }}>Pod settings</h2>
        <EditPod pod={pod} />
      </div>
    </div>
  );
}
