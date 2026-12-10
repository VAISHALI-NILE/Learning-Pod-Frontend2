import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useDocumentTitle } from "../lib/hooks";
import { Button, ErrorState, Spinner } from "../components/ui/primitives";
import { useToast } from "../components/ui/Toast";

export default function JoinByCode() {
  useDocumentTitle("Joining pod");
  const { code } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [error, setError] = useState(null);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api.post("/api/pods/join-by-code", { code })
      .then((d) => { toast.success(d.message); qc.invalidateQueries(); navigate(`/pods/${d.pod_id}`, { replace: true }); })
      .catch(setError);
  }, [code, navigate, qc, toast]);
  return (
    <div className="page" style={{ maxWidth: 560 }}>
      {error ? (
        <>
          <ErrorState error={error} title="This invite didn't work" />
          <div className="row" style={{ justifyContent: "center", marginTop: 16 }}><Button to="/discover">Discover pods</Button><Link to="/dashboard" className="btn btn-ghost">Go home</Link></div>
        </>
      ) : (
        <div className="fullpage" style={{ minHeight: "40vh" }}><Spinner /><p className="muted">Joining the pod…</p></div>
      )}
    </div>
  );
}
