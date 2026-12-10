import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search, SearchX, X, Plus } from "lucide-react";
import { api, qs } from "../lib/api";
import { useDebounced, useDocumentTitle } from "../lib/hooks";
import { SUBJECTS } from "../lib/constants";
import { Button, EmptyState, ErrorState, PageHeader } from "../components/ui/primitives";
import { PodCard, PodCardSkeleton } from "../components/pods/PodCard";

export default function Discover() {
  useDocumentTitle("Discover pods");
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get("q") || "");
  const debounced = useDebounced(text, 300);
  const filters = {
    q: params.get("q") || "",
    subject: params.get("subject") || "",
    tag: params.get("tag") || "",
    sort: params.get("sort") || "newest",
    open_only: params.get("open_only") || "",
    page: Number(params.get("page")) || 1,
  };
  const update = (patch) => {
    const next = { ...filters, page: 1, ...patch };
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v && !(k === "sort" && v === "newest") && !(k === "page" && v === 1)) p.set(k, v);
    setParams(p, { replace: true });
  };
  useEffect(() => { if (debounced !== filters.q) update({ q: debounced.trim() }); }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = useQuery({ queryKey: ["pods", "discover", filters], queryFn: ({ signal }) => api.get(`/api/pods${qs({ ...filters, limit: 12 })}`, { signal }), placeholderData: keepPreviousData });
  const facets = useQuery({ queryKey: ["pods", "facets"], queryFn: () => api.get("/api/pods/facets"), staleTime: 60000 });
  const active = filters.q || filters.subject || filters.tag || filters.open_only;

  return (
    <div className="page">
      <PageHeader title="Discover pods" description="Find a study group for your course, exam or topic." actions={<Button icon={Plus} to="/pods/new">Start a pod</Button>} />

      <div className="discover-bar" role="search">
        <div className="search-input">
          <Search aria-hidden="true" />
          <label htmlFor="pod-search" className="sr-only">Search pods</label>
          <input id="pod-search" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search by name, topic or course…" maxLength={80} />
          {text && <button aria-label="Clear search" onClick={() => setText("")}><X size={16} /></button>}
        </div>
        <label className="sr-only" htmlFor="subject-filter">Subject</label>
        <select id="subject-filter" className="select" value={filters.subject} onChange={(e) => update({ subject: e.target.value })}>
          <option value="">All subjects</option>
          {SUBJECTS.map((s) => {
            const c = facets.data?.subjects.find((f) => f.name === s)?.count;
            return <option key={s} value={s}>{s}{c ? ` (${c})` : ""}</option>;
          })}
        </select>
        <label className="sr-only" htmlFor="sort">Sort by</label>
        <select id="sort" className="select" value={filters.sort} onChange={(e) => update({ sort: e.target.value })}>
          <option value="newest">Newest</option>
          <option value="popular">Most members</option>
          <option value="name">Name A to Z</option>
        </select>
      </div>

      <div className="row-wrap" aria-label="Filters">
        <button className="chip" aria-pressed={filters.open_only === "true"} onClick={() => update({ open_only: filters.open_only ? "" : "true" })}>Open to join instantly</button>
        {facets.data?.tags.slice(0, 10).map((t) => (
          <button key={t.name} className="chip" aria-pressed={filters.tag === t.name} onClick={() => update({ tag: filters.tag === t.name ? "" : t.name })}>#{t.name}</button>
        ))}
        {active && <Button size="sm" variant="ghost" onClick={() => { setText(""); setParams({}, { replace: true }); }}>Clear filters</Button>}
      </div>

      <p className="small muted" aria-live="polite">{q.data ? `${q.data.total} ${q.data.total === 1 ? "pod" : "pods"}${active ? " match your filters" : ""}` : " "}</p>

      {q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : q.isLoading ? (
        <div className="pod-grid">{Array.from({ length: 6 }).map((_, i) => <PodCardSkeleton key={i} />)}</div>
      ) : q.data.items.length === 0 ? (
        <EmptyState icon={SearchX} title={active ? "No pods match" : "No public pods yet"}
          action={<Button variant="primary" icon={Plus} to="/pods/new">Start a pod{filters.q ? ` for “${filters.q}”` : ""}</Button>}>
          {active ? "Try a broader search or another subject, or start the pod you're looking for." : "Be the first: start a pod and invite your classmates."}
        </EmptyState>
      ) : (
        <>
          <div className="pod-grid" style={{ opacity: q.isPlaceholderData ? 0.6 : 1 }}>{q.data.items.map((p) => <PodCard key={p.id} pod={p} />)}</div>
          {q.data.pages > 1 && (
            <nav className="pagination" aria-label="Pages">
              <Button size="sm" disabled={filters.page <= 1} onClick={() => update({ page: filters.page - 1 })}>Previous</Button>
              <span className="small muted">Page {filters.page} of {q.data.pages}</span>
              <Button size="sm" disabled={filters.page >= q.data.pages} onClick={() => update({ page: filters.page + 1 })}>Next</Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
