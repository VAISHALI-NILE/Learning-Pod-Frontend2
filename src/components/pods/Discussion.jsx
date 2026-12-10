import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Flag, Megaphone, MessagesSquare, Trash2 } from "lucide-react";
import { api, qs } from "../../lib/api";
import { relativeTime } from "../../lib/format";
import { Avatar, Button, EmptyState, ErrorState, Skeleton, TextField } from "../ui/primitives";
import { ConfirmDialog, Dialog } from "../ui/Dialog";
import { useToast } from "../ui/Toast";

export function ReportDialog({ open, onClose, type, id }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const report = useMutation({
    mutationFn: () => api.post(`/api/reports/${type}/${id}`, { reason }),
    onSuccess: (d) => { toast.success(d.message); setReason(""); onClose(); },
    onError: (e) => setError(e.fields?.reason || e.message),
  });
  return (
    <Dialog open={open} onClose={onClose} title="Report this content" size="sm" description="The pod owner will review it. Reports are private."
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="danger" loading={report.isPending} onClick={() => report.mutate()}>Send report</Button></>}>
      <TextField label="What's wrong?" multiline rows={3} maxLength={300} value={reason} onChange={(e) => { setReason(e.target.value); setError(""); }}
        error={error} placeholder="e.g. Spam, harassment, or sharing exam answers" />
    </Dialog>
  );
}

function PostItem({ post, podId }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [report, setReport] = useState(false);
  const del = useMutation({
    mutationFn: () => api.del(`/api/posts/${post.id}`),
    onSuccess: () => { toast.success("Post deleted."); qc.invalidateQueries({ queryKey: ["posts", podId] }); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <li className={`post ${post.kind === "announcement" ? "announcement" : ""}`}>
      <Avatar user={post.author} size={36} />
      <div className="post-main">
        <div className="row-wrap">
          {post.author ? <Link to={`/u/${post.author.id}`} className="post-author">{post.author.name}</Link> : <span className="post-author">Former member</span>}
          {post.kind === "announcement" && <span className="chip chip-accent"><Megaphone size={13} aria-hidden="true" /> Announcement</span>}
          <time className="xs muted" dateTime={post.created_at}>{relativeTime(post.created_at)}</time>
        </div>
        <p className="pre-wrap post-body">{post.body}</p>
      </div>
      <div className="post-actions">
        {post.can_delete
          ? <button className="btn btn-ghost icon-btn" aria-label="Delete post" onClick={() => setConfirm(true)}><Trash2 /></button>
          : <button className="btn btn-ghost icon-btn" aria-label="Report post" onClick={() => setReport(true)}><Flag /></button>}
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this post?" confirmLabel="Delete" onConfirm={() => del.mutateAsync()}>
        This removes it for everyone in the pod.
      </ConfirmDialog>
      <ReportDialog open={report} onClose={() => setReport(false)} type="post" id={post.id} />
    </li>
  );
}

export function Discussion({ pod }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [body, setBody] = useState("");
  const [kind, setKind] = useState("discussion");
  const isOwner = pod.membership === "owner";
  const q = useQuery({ queryKey: ["posts", pod.id, page], queryFn: () => api.get(`/api/pods/${pod.id}/posts${qs({ page })}`), placeholderData: (p) => p, refetchInterval: 30000 });
  const send = useMutation({
    mutationFn: () => api.post(`/api/pods/${pod.id}/posts`, { body, kind }),
    onSuccess: () => {
      setBody(""); setKind("discussion"); setPage(1);
      qc.invalidateQueries({ queryKey: ["posts", pod.id] });
      toast.success(kind === "announcement" ? "Announcement posted and members notified." : "Posted.");
    },
    onError: (e) => toast.error(e.fields?.body || e.message),
  });

  return (
    <div className="stack">
      <form className="card card-pad stack-sm composer" onSubmit={(e) => { e.preventDefault(); if (body.trim()) send.mutate(); }}>
        <label htmlFor="composer" className="sr-only">Write a post</label>
        <textarea id="composer" className="textarea" rows={3} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)}
          placeholder={isOwner ? "Share an update, ask a question, or post an announcement…" : "Ask a question or share what you're working on…"} />
        <div className="row-wrap">
          {isOwner && (
            <label className="switch small">
              <input type="checkbox" role="switch" checked={kind === "announcement"} onChange={(e) => setKind(e.target.checked ? "announcement" : "discussion")} />
              <span>Post as announcement <span className="xs muted">(pinned, notifies members)</span></span>
            </label>
          )}
          <div className="spacer" />
          <span className="xs muted">{body.length > 1800 ? `${2000 - body.length} left` : ""}</span>
          <Button type="submit" variant="primary" loading={send.isPending} disabled={!body.trim()}>Post</Button>
        </div>
      </form>

      {q.isLoading ? (
        <div className="card card-pad stack">{[1, 2, 3].map((i) => <div key={i} className="row"><Skeleton h={36} w={36} r="50%" /><div style={{ flex: 1 }} className="stack-sm"><Skeleton w="30%" /><Skeleton /></div></div>)}</div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : q.data.total === 0 ? (
        <EmptyState icon={MessagesSquare} title="No posts yet">Start the conversation: share what you're studying this week or ask a question.</EmptyState>
      ) : (
        <>
          {page === 1 && q.data.pinned.length > 0 && (
            <section aria-label="Announcements" className="card pinned">
              <ul className="list">{q.data.pinned.map((p) => <PostItem key={`pin-${p.id}`} post={p} podId={pod.id} />)}</ul>
            </section>
          )}
          <section aria-label="All posts" className="card">
            <ul className="list">{q.data.items.map((p) => <PostItem key={p.id} post={p} podId={pod.id} />)}</ul>
          </section>
          {q.data.pages > 1 && (
            <nav className="pagination" aria-label="Posts pages">
              <Button size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Newer</Button>
              <span className="small muted">Page {page} of {q.data.pages}</span>
              <Button size="sm" disabled={page >= q.data.pages} onClick={() => setPage((p) => p + 1)}>Older</Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
