import { useState } from "react";
import { Plus, X } from "lucide-react";
import { SUBJECTS } from "../../lib/constants";
import { Button, Field, SelectField, TextField, Alert } from "../ui/primitives";
import { TagInput } from "../ui/TagInput";
import { PodCard } from "./PodCard";

export const emptyPod = {
  name: "", description: "", subject: "", tags: [], goals: [], max_members: 12,
  is_public: true, join_policy: "approval", schedule: "",
};

function clientValidate(v) {
  const e = {};
  if (v.name.trim().length < 3) e.name = "Give your pod a name (3+ characters)";
  if (v.description.trim().length < 10) e.description = "Describe what the pod is about (10+ characters)";
  if (!v.subject) e.subject = "Choose a subject";
  const max = Number(v.max_members);
  if (!Number.isInteger(max) || max < 2 || max > 200) e.max_members = "Choose between 2 and 200";
  return e;
}

export function PodForm({ initial = emptyPod, submitLabel, onSubmit, busy, serverError, serverFields = {}, showPreview = true, minMembers = 2 }) {
  const [v, setV] = useState({ ...emptyPod, ...initial });
  const [errors, setErrors] = useState({});
  const [goalDraft, setGoalDraft] = useState("");
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));
  const err = (k) => errors[k] || serverFields[k];

  const addGoal = () => {
    const g = goalDraft.trim();
    if (!g || v.goals.length >= 6) return;
    setV((s) => ({ ...s, goals: [...s.goals, g] }));
    setGoalDraft("");
  };

  const submit = (e) => {
    e.preventDefault();
    const found = clientValidate(v);
    if (Number(v.max_members) < minMembers) found.max_members = `Must be at least ${minMembers} (current members)`;
    setErrors(found);
    if (Object.keys(found).length) {
      document.querySelector(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }
    onSubmit({ ...v, max_members: Number(v.max_members), schedule: v.schedule.trim() });
  };

  return (
    <div className={showPreview ? "form-with-preview" : ""}>
      <form className="card card-pad stack" onSubmit={submit} noValidate>
        {serverError && <Alert tone="error">{serverError}</Alert>}
        <section className="stack">
          <h2 className="form-section-title">The basics</h2>
          <TextField label="Pod name" name="name" value={v.name} onChange={set("name")} maxLength={80} error={err("name")}
            placeholder="e.g. Organic Chemistry Problem Solvers" />
          <TextField label="What will you study together?" name="description" multiline rows={4} maxLength={1000} value={v.description}
            onChange={set("description")} error={err("description")}
            hint="Mention the course, exam or topic and how the pod works. This is what students see first." />
          <div className="form-grid">
            <SelectField label="Subject" name="subject" value={v.subject} onChange={set("subject")} error={err("subject")}>
              <option value="">Choose a subject…</option>
              {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </SelectField>
            <TextField label="Usual schedule" name="schedule" optional value={v.schedule} onChange={set("schedule")} maxLength={120}
              placeholder="e.g. Tue & Thu evenings" hint="A short summary. You'll schedule exact sessions later." error={err("schedule")} />
          </div>
          <TagInput label="Topics" optional value={v.tags} onChange={set("tags")} max={8} error={err("tags")}
            hint="Helps students find your pod, e.g. stoichiometry, midterm prep." />
        </section>

        <section className="stack">
          <h2 className="form-section-title">Goals</h2>
          <Field label="What should the pod achieve?" optional hint="Add up to 6 goals. Members see them on the pod page.">
            {(a11y) => (
              <div className="stack-sm">
                <div className="row">
                  <input className="input" {...a11y} value={goalDraft} maxLength={140} onChange={(e) => setGoalDraft(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addGoal(); } }}
                    placeholder="e.g. Finish all past papers before May" disabled={v.goals.length >= 6} />
                  <Button icon={Plus} onClick={addGoal} disabled={!goalDraft.trim() || v.goals.length >= 6}>Add</Button>
                </div>
                {v.goals.length > 0 && (
                  <ul className="list goal-edit-list">
                    {v.goals.map((g, i) => (
                      <li key={`${g}-${i}`} className="list-item">
                        <span className="goal-bullet" aria-hidden="true" />
                        <span style={{ flex: 1 }}>{g}</span>
                        <button type="button" className="btn btn-ghost icon-btn" aria-label={`Remove goal: ${g}`}
                          onClick={() => setV((s) => ({ ...s, goals: s.goals.filter((_, j) => j !== i) }))}><X /></button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </Field>
        </section>

        <section className="stack">
          <h2 className="form-section-title">Who can join</h2>
          <fieldset className="choice-group" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="field-label" style={{ marginBottom: 8 }}>Visibility</legend>
            <label className="choice">
              <input type="radio" name="visibility" checked={v.is_public} onChange={() => setV((s) => ({ ...s, is_public: true }))} />
              <div><strong>Public</strong><span>Listed in Discover. Anyone can find it.</span></div>
            </label>
            <label className="choice">
              <input type="radio" name="visibility" checked={!v.is_public} onChange={() => setV((s) => ({ ...s, is_public: false }))} />
              <div><strong>Private</strong><span>Hidden. Join only with your invite link or code.</span></div>
            </label>
          </fieldset>
          {v.is_public && (
            <fieldset className="choice-group" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="field-label" style={{ marginBottom: 8 }}>Joining</legend>
              <label className="choice">
                <input type="radio" name="join_policy" checked={v.join_policy === "approval"} onChange={() => setV((s) => ({ ...s, join_policy: "approval" }))} />
                <div><strong>Approve requests</strong><span>You review each request first.</span></div>
              </label>
              <label className="choice">
                <input type="radio" name="join_policy" checked={v.join_policy === "open"} onChange={() => setV((s) => ({ ...s, join_policy: "open" }))} />
                <div><strong>Open</strong><span>Students join instantly.</span></div>
              </label>
            </fieldset>
          )}
          <TextField label="Maximum members" name="max_members" type="number" min={minMembers} max={200} inputMode="numeric"
            value={v.max_members} onChange={set("max_members")} error={err("max_members")} style={{ maxWidth: 160 }}
            hint="Small pods (5 to 15) tend to stay the most active." />
        </section>

        <div className="row" style={{ justifyContent: "flex-end" }}>
          <Button type="submit" variant="primary" size="lg" loading={busy}>{submitLabel}</Button>
        </div>
      </form>

      {showPreview && (
        <aside className="preview" aria-label="Preview">
          <p className="eyebrow" style={{ marginBottom: 8 }}>Preview in Discover</p>
          <PodCard pod={{
            id: "preview", name: v.name || "Your pod name", description: v.description || "Your description appears here.",
            subject: v.subject, tags: v.tags, schedule: v.schedule, is_public: v.is_public, join_policy: v.join_policy,
            member_count: 1, max_members: Number(v.max_members) || 12, membership: "none",
          }} />
        </aside>
      )}
    </div>
  );
}
