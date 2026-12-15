import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, LogOut, Settings, UserPlus } from "lucide-react";
import { api } from "../../lib/api";
import { Button, TextField } from "../ui/primitives";
import { ConfirmDialog, Dialog } from "../ui/Dialog";
import { useToast } from "../ui/Toast";

export function MembershipActions({ pod, onManage }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [requestOpen, setRequestOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["pod", pod.id] });
    qc.invalidateQueries({ queryKey: ["pods"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
    qc.invalidateQueries({ queryKey: ["my-pods"] });
  };
  const useAction = (fn) => useMutation({
    mutationFn: fn,
    onSuccess: (d) => { toast.success(d.message); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const join = useAction(() => api.post(`/api/pods/${pod.id}/join`));
  const request = useAction(() => api.post(`/api/pods/${pod.id}/requests`, { message }));
  const withdraw = useAction(() => api.del(`/api/pods/${pod.id}/requests/mine`));
  const leave = useAction(() => api.post(`/api/pods/${pod.id}/leave`));

  const full = pod.member_count >= pod.max_members;

  switch (pod.membership) {
    case "owner":
      return <Button icon={Settings} onClick={onManage}>Manage pod</Button>;
    case "member":
      return (
        <>
          <Button variant="ghost" icon={LogOut} onClick={() => setLeaveOpen(true)}>Leave pod</Button>
          <ConfirmDialog open={leaveOpen} onClose={() => setLeaveOpen(false)} title={`Leave ${pod.name}?`} confirmLabel="Leave pod"
            onConfirm={() => leave.mutateAsync()}>
            You'll stop seeing its discussion, resources and sessions. {pod.is_public ? "You can rejoin later." : "You'll need a new invite to rejoin."}
          </ConfirmDialog>
        </>
      );
    case "requested":
      return (
        <div className="row-wrap">
          <span className="chip chip-amber"><Clock size={14} aria-hidden="true" /> Request pending</span>
          <Button variant="ghost" size="sm" loading={withdraw.isPending} onClick={() => withdraw.mutate()}>Withdraw</Button>
        </div>
      );
    case "invited":
      return <Button variant="primary" icon={Check} loading={join.isPending} onClick={() => join.mutate()}>Accept invite</Button>;
    default:
      if (full) return <Button disabled>Pod is full</Button>;
      if (pod.join_policy === "open") {
        return <Button variant="primary" icon={UserPlus} loading={join.isPending} onClick={() => join.mutate()}>Join pod</Button>;
      }
      return (
        <>
          <Button variant="primary" icon={UserPlus} onClick={() => setRequestOpen(true)}>Request to join</Button>
          <Dialog open={requestOpen} onClose={() => setRequestOpen(false)} title={`Ask to join ${pod.name}`}
            description="The pod owner reviews requests. A short note helps them say yes."
            footer={<>
              <Button onClick={() => setRequestOpen(false)}>Cancel</Button>
              <Button variant="primary" loading={request.isPending}
                onClick={() => request.mutate(undefined, { onSuccess: () => { setRequestOpen(false); setMessage(""); } })}>Send request</Button>
            </>}>
            <TextField label="Message to the owner" optional multiline maxLength={300} value={message}
              onChange={(e) => setMessage(e.target.value)} placeholder="e.g. I'm taking MATH 201 this term and want to keep up with problem sets."
              hint={`${300 - message.length} characters left`} />
          </Dialog>
        </>
      );
  }
}
