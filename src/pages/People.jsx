import { useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search, UserSearch, X } from "lucide-react";
import { api, qs } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useDebounced, useDocumentTitle } from "../lib/hooks";
import { levelLabel } from "../lib/constants";
import { Avatar, Button, Chip, EmptyState, ErrorState, PageHeader, Skeleton } from "../components/ui/primitives";

export default function People() {
  useDocumentTitle("Students");
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [interest, setInterest] = useState("");
  const [page, setPage] = useState(1);
  const q2 = useDebounced(text.trim(), 300);
  const q = useQuery({ queryKey: ["people", q2, interest, page], queryFn: () => api.get(`/api/people${qs({ q: q2, interest, page })}`), placeholderData: keepPreviousData });

  return (
    <div className="page">
      <PageHeader title="Students" description="Find people studying the same things and invite them to your pods. Only students who chose to be listed appear here." />
      <div className="discover-bar" role="search">
        <div className="search-input">
          <Search aria-hidden="true" />
          <label htmlFor="people-search" className="sr-only">Search students</label>
          <input id="people-search" type="search" value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} placeholder="Search by name or interest…" maxLength={80} />
          {text && <button aria-label="Clear search" onClick={() => setText("")}><X size={16} /></button>}
        </div>
      </div>
      {user.interests?.length > 0 && (
        <div className="row-wrap" aria-label="Filter by your interests">
          <span className="xs muted">Your interests:</span>
          {user.interests.map((i) => <button key={i} className="chip" aria-pressed={interest === i} onClick={() => { setInterest(interest === i ? "" : i); setPage(1); }}>{i}</button>)}
        </div>
      )}
      {q.isLoading ? (
        <div className="people-grid">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="card card-pad stack-sm"><Skeleton h={48} w={48} r="50%" /><Skeleton w="60%" /><Skeleton /></div>)}</div>
      ) : q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : q.data.items.length === 0 ? (
        <EmptyState icon={UserSearch} title="No students found">{text || interest ? "Try a different name or interest." : "As more students join and opt in to the directory, they'll appear here."}</EmptyState>
      ) : (
        <>
          <div className="people-grid">
            {q.data.items.map((p) => (
              <Link key={p.id} to={`/u/${p.id}`} className="card card-pad person-card">
                <Avatar user={p} size={52} />
                <div style={{ minWidth: 0 }}>
                  <h3 className="person-name">{p.name}</h3>
                  <p className="xs muted">{[levelLabel(p.academic_level), p.institution].filter(Boolean).join(" · ") || "Student"}</p>
                </div>
                {p.bio && <p className="small muted clamp-2">{p.bio}</p>}
                {p.interests.length > 0 && (
                  <div className="row-wrap">
                    {p.interests.slice(0, 4).map((i) => <Chip key={i} tone={p.shared_interests.includes(i) ? "green" : undefined}>{i}</Chip>)}
                  </div>
                )}
              </Link>
            ))}
          </div>
          {q.data.pages > 1 && (
            <nav className="pagination" aria-label="Pages">
              <Button size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <span className="small muted">Page {page} of {q.data.pages}</span>
              <Button size="sm" disabled={page >= q.data.pages} onClick={() => setPage(page + 1)}>Next</Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
