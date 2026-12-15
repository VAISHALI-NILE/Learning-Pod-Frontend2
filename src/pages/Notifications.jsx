import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellOff, CalendarClock, CalendarX, Check, CheckCheck, Megaphone, UserCheck, UserPlus, UserX, X } from "lucide-react";
import { api, qs } from "../lib/api";
import { useDocumentTitle } from "../lib/hooks";
import { relativeTime } from "../lib/format";
import { Avatar, Button, EmptyState, ErrorState, PageHeader, Skeleton } from "../components/ui/primitives";
import { useToast } from "../components/ui/Toast";

const ICONS = {
  join_request: UserPlus, request_approved: UserCheck, request_declined: UserX, invite: UserPlus, member_joined: UserCheck,
  session_scheduled: CalendarClock, session_updated: CalendarClock, session_cancelled: CalendarX, announcement: Megaphone,
};

function target(n) {
  if (!n.pod) return null;
  if (n.type === "join_request") return `/pods/${n.pod.id}?tab=manage`;
  if (n.type.startsWith("session")) return `/pods/${n.pod.id}?tab=sessions`;
  if (n.type === "announcement") return `/pods/${n.pod.id}?tab=discussion`;
  return `/pods/${n.pod.id}`;
}

export default function Notifications() {
  useDocumentTitle("Notifications");
  const [page, setPage] = useState(1);
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ["notifications", "list", page], queryFn: () => api.get(`/api/notifications${qs({ page })}`), placeholderData: keepPreviousData });
  const refresh = () => qc.invalidateQueries({ queryKey: ["notifications"] });
  const readAll = useMutation({ mutationFn: () => api.post("/api/notifications/read-all"), onSuccess: refresh });
  const invite = useMutation({
    mutationFn: ({ id, decision }) => api.post(`/api/invites/${id}/${decision}`),
    onSuccess: (d, vars) => { toast.success(d.message); qc.invalidateQueries(); if (vars.decision === "accept") navigate(`/pods/${d.pod_id}`); },
    onError: (e) => { toast.error(e.message); refresh(); },
  });
  const open = async (n) => {
    if (!n.read) { api.post(`/api/notifications/${n.id}/read`).then(refresh).catch(() => {}); }
    const to = target(n);
    if (to) navigate(to);
  };

  return (
    <div className="page narrow">
      <PageHeader title="Notifications" actions={q.data?.unread > 0 && <Button size="sm" icon={CheckCheck} loading={readAll.isPending} onClick={() => readAll.mutate()}>Mark all as read</Button>} />
      {q.isLoading ? <div className="card card-pad stack">{[1, 2, 3, 4].map((i) => <Skeleton key={i} h={44} />)}</div> : q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : q.data.items.length === 0 ? (
        <EmptyState icon={BellOff} title="You're all caught up">Join requests, invites, new sessions and announcements will appear here.</EmptyState>
      ) : (
        <>
          <ul className="card notif-list">
            {q.data.items.map((n) => {
              const Icon = ICONS[n.type] || Megaphone;
              const pendingInvite = n.type === "invite" && n.join_request?.status === "pending";
              return (
                <li key={n.id} className={`notif ${n.read ? "" : "unread"}`}>
                  <span className="notif-avatar">{n.actor ? <Avatar user={n.actor} size={40} /> : <span className="activity-icon"><Icon aria-hidden="true" /></span>}<span className="notif-badge"><Icon aria-hidden="true" /></span></span>
                  <button className="notif-main" onClick={() => open(n)}>
                    <span className="small">{n.text}</span>
                    <span className="xs muted">{relativeTime(n.created_at)}{n.type === "invite" && n.join_request && n.join_request.status !== "pending" ? ` · ${n.join_request.status === "approved" ? "Accepted" : "Declined"}` : ""}</span>
                  </button>
                  {pendingInvite && (
                    <div className="row">
                      <Button size="sm" variant="ghost" icon={X} disabled={invite.isPending} onClick={() => invite.mutate({ id: n.join_request.id, decision: "decline" })}>Decline</Button>
                      <Button size="sm" variant="primary" icon={Check} disabled={invite.isPending} onClick={() => invite.mutate({ id: n.join_request.id, decision: "accept" })}>Join</Button>
                    </div>
                  )}
                  {!n.read && <span className="unread-dot" aria-label="Unread" />}
                </li>
              );
            })}
          </ul>
          {q.data.pages > 1 && (
            <nav className="pagination" aria-label="Pages">
              <Button size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Newer</Button>
              <span className="small muted">Page {page} of {q.data.pages}</span>
              <Button size="sm" disabled={page >= q.data.pages} onClick={() => setPage(page + 1)}>Older</Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
