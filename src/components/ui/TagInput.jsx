import { useState } from "react";
import { X } from "lucide-react";
import { Field } from "./primitives";

export function TagInput({ label, hint, error, value, onChange, max = 8, placeholder = "Type and press Enter", suggestions = [], optional }) {
  const [draft, setDraft] = useState("");
  const add = (raw) => {
    const t = raw.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 30);
    if (!t || value.includes(t) || value.length >= max) return;
    onChange([...value, t]);
  };
  const onKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(draft);
      setDraft("");
    } else if (e.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };
  const remaining = suggestions.filter((s) => !value.includes(s)).slice(0, 8);
  return (
    <Field label={label} hint={hint || `Up to ${max}. Press Enter after each one.`} error={error} optional={optional}>
      {(a11y) => (
        <div className="stack-sm">
          <div className="tag-input">
            {value.map((t) => (
              <span key={t} className="chip chip-accent">
                {t}
                <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}><X size={12} /></button>
              </span>
            ))}
            <input {...a11y} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown}
              onBlur={() => { if (draft) { add(draft); setDraft(""); } }}
              placeholder={value.length >= max ? "Limit reached" : placeholder} disabled={value.length >= max} maxLength={30} />
          </div>
          {remaining.length > 0 && value.length < max && (
            <div className="row-wrap" aria-label="Suggestions">
              {remaining.map((s) => (
                <button type="button" key={s} className="chip chip-outline" onClick={() => add(s)}>+ {s}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </Field>
  );
}
