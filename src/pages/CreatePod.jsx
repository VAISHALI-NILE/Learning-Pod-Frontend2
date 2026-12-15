import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useDocumentTitle } from "../lib/hooks";
import { PageHeader } from "../components/ui/primitives";
import { useToast } from "../components/ui/Toast";
import { PodForm } from "../components/pods/PodForm";

export default function CreatePod() {
  useDocumentTitle("Start a pod");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [fields, setFields] = useState({});
  const [error, setError] = useState("");
  const create = useMutation({
    mutationFn: (body) => api.post("/api/pods", body),
    onSuccess: (d) => {
      qc.invalidateQueries();
      toast.success("Your pod is live. Schedule a first session or invite people.");
      navigate(`/pods/${d.pod.id}`, { replace: true, state: { created: true } });
    },
    onError: (e) => { setFields(e.fields || {}); setError(e.message); window.scrollTo({ top: 0, behavior: "smooth" }); },
  });
  return (
    <div className="page">
      <PageHeader title="Start a study pod" description="A pod is a small group that studies the same thing together. You can change everything later." />
      <PodForm submitLabel="Create pod" busy={create.isPending} serverError={error} serverFields={fields} onSubmit={(v) => { setError(""); create.mutate(v); }} />
    </div>
  );
}
