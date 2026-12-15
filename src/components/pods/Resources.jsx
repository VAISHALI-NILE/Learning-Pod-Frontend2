import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, ExternalLink, FileText, Flag, FolderOpen, Link2, Trash2, Upload } from "lucide-react";
import { api, downloadFile } from "../../lib/api";
import { fileSize, relativeTime } from "../../lib/format";
import { Alert, Button, Chip, EmptyState, ErrorState, Skeleton, TextField } from "../ui/primitives";
import { ConfirmDialog, Dialog } from "../ui/Dialog";
import { useToast } from "../ui/Toast";
import { ReportDialog } from "./Discussion";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.docx,.pptx,.xlsx,.txt,.md";

function AddResourceDialog({ open, onClose, pod, folders }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [mode, setMode] = useState("link");
  const [v, setV] = useState({ title: "", url: "", note: "", folder: "General" });
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      if (mode === "link") return api.post(`/api/pods/${pod.id}/resources/link`, v);
      const form = new FormData();
      form.append("title", v.title);
      form.append("note", v.note);
      form.append("folder", v.folder || "General");
      form.append("file", file);
      return api.upload(`/api/pods/${pod.id}/resources/file`, form);
    },
    onSuccess: () => {
      toast.success("Resource shared with the pod.");
      qc.invalidateQueries({ queryKey: ["resources", pod.id] });
      setV({ title: "", url: "", note: "", folder: "General" }); setFile(null); setErrors({});
      onClose();
    },
    onError: (e) => setErrors({ ...e.fields, _: e.message }),
  });

  const submit = (e) => {
    e.preventDefault();
    const found = {};
    if (!v.title.trim()) found.title = "Add a title";
    if (mode === "link" && !/^https?:\/\/\S+\.\S+/.test(v.url.trim())) found.url = "Enter a full link starting with https://";
    if (mode === "file" && !file) found.file = "Choose a file";
    if (file && file.size > 8 * 1024 * 1024) found.file = "Files can be up to 8 MB";
    setErrors(found);
    if (!Object.keys(found).length) save.mutate();
  };

  return (
    <Dialog open={open} onClose={onClose} title="Share a resource" description="Visible to pod members only."
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="res-form" loading={save.isPending}>Share</Button></>}>
      <form id="res-form" className="stack" onSubmit={submit} noValidate>
        <div className="segmented" role="radiogroup" aria-label="Resource type">
          <button type="button" role="radio" aria-checked={mode === "link"} onClick={() => setMode("link")}><Link2 size={16} aria-hidden="true" /> Link</button>
          <button type="button" role="radio" aria-checked={mode === "file"} onClick={() => setMode("file")}><Upload size={16} aria-hidden="true" /> File</button>
        </div>
        {errors._ && Object.keys(errors).length === 1 && <Alert tone="error">{errors._}</Alert>}
        <TextField label="Title" value={v.title} onChange={set("title")} maxLength={120} error={errors.title} placeholder="e.g. Week 3 lecture notes" />
        {mode === "link" ? (
          <TextField label="Link" type="url" value={v.url} onChange={set("url")} error={errors.url} placeholder="https://…" />
        ) : (
          <div className="field">
            <span className="field-label">File</span>
            <div className="file-drop">
              <input ref={fileRef} id="res-file" type="file" accept={ACCEPT} className="sr-only" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              <label htmlFor="res-file" className="btn"><Upload aria-hidden="true" /> {file ? "Change file" : "Choose file"}</label>
              <span className="small muted">{file ? `${file.name} · ${fileSize(file.size)}` : "PDF, images, Word, PowerPoint, Excel or text. Up to 8 MB."}</span>
            </div>
            {errors.file && <p className="field-error" role="alert">{errors.file}</p>}
          </div>
        )}
        <div className="form-grid">
          <TextField label="Folder" value={v.folder} onChange={set("folder")} maxLength={40} list="folder-options" error={errors.folder} />
          <datalist id="folder-options">{folders.map((f) => <option key={f} value={f} />)}</datalist>
          <TextField label="Note" optional value={v.note} onChange={set("note")} maxLength={400} placeholder="Why it's useful" />
        </div>
      </form>
    </Dialog>
  );
}

function ResourceRow({ r, podId }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [report, setReport] = useState(false);
  const [busy, setBusy] = useState(false);
  const del = useMutation({
    mutationFn: () => api.del(`/api/resources/${r.id}`),
    onSuccess: () => { toast.success("Resource removed."); qc.invalidateQueries({ queryKey: ["resources", podId] }); },
    onError: (e) => toast.error(e.message),
  });
  const download = async () => {
    setBusy(true);
    try { await downloadFile(r.url, r.file_name); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <li className="list-item resource">
      <span className="resource-icon" aria-hidden="true">{r.kind === "link" ? <Link2 /> : <FileText />}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p className="resource-title">{r.title}</p>
        <p className="xs muted">
          {r.kind === "file" ? `${r.file_name} · ${fileSize(r.file_size)}` : new URL(r.url).hostname} · {r.uploaded_by?.first_name || "Former member"} · {relativeTime(r.created_at)}
        </p>
        {r.note && <p className="small muted" style={{ marginTop: 2 }}>{r.note}</p>}
      </div>
      {r.kind === "link"
        ? <a className="btn btn-sm" href={r.url} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink aria-hidden="true" /> Open</a>
        : <Button size="sm" icon={Download} loading={busy} onClick={download}>Download</Button>}
      {r.can_delete
        ? <button className="btn btn-ghost icon-btn" aria-label={`Remove ${r.title}`} onClick={() => setConfirm(true)}><Trash2 /></button>
        : <button className="btn btn-ghost icon-btn" aria-label={`Report ${r.title}`} onClick={() => setReport(true)}><Flag /></button>}
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Remove this resource?" confirmLabel="Remove" onConfirm={() => del.mutateAsync()}>
        “{r.title}” will be removed for everyone in the pod.
      </ConfirmDialog>
      <ReportDialog open={report} onClose={() => setReport(false)} type="resource" id={r.id} />
    </li>
  );
}

export function Resources({ pod }) {
  const [open, setOpen] = useState(false);
  const [folder, setFolder] = useState("All");
  const q = useQuery({ queryKey: ["resources", pod.id], queryFn: () => api.get(`/api/pods/${pod.id}/resources`) });
  const folders = useMemo(() => [...new Set((q.data?.items || []).map((r) => r.folder || "General"))].sort(), [q.data]);
  const items = (q.data?.items || []).filter((r) => folder === "All" || r.folder === folder);

  return (
    <div className="stack">
      <div className="row-wrap">
        <div className="row-wrap" role="group" aria-label="Filter by folder">
          {["All", ...folders].map((f) => (
            <button key={f} className="chip" aria-pressed={folder === f} onClick={() => setFolder(f)}>
              {f !== "All" && <FolderOpen size={13} aria-hidden="true" />} {f}
            </button>
          ))}
        </div>
        <div className="spacer" />
        <Button variant="primary" icon={Upload} onClick={() => setOpen(true)}>Share resource</Button>
      </div>
      {q.isLoading ? (
        <div className="card card-pad stack">{[1, 2, 3].map((i) => <Skeleton key={i} h={40} />)}</div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : items.length === 0 ? (
        <EmptyState icon={FolderOpen} title={folder === "All" ? "No resources yet" : `Nothing in ${folder}`}
          action={<Button onClick={() => setOpen(true)}>Share the first one</Button>}>
          Share notes, slides, past papers or useful links so everyone studies from the same material.
        </EmptyState>
      ) : (
        <div className="card card-pad"><ul className="list">{items.map((r) => <ResourceRow key={r.id} r={r} podId={pod.id} />)}</ul></div>
      )}
      <p className="xs muted"><Chip>Tip</Chip> Files are stored securely and only pod members can download them.</p>
      <AddResourceDialog open={open} onClose={() => setOpen(false)} pod={pod} folders={folders} />
    </div>
  );
}
