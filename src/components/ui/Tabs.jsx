import { useRef } from "react";

// Accessible tabs (roving focus with arrow keys).
export function Tabs({ tabs, value, onChange, label }) {
  const refs = useRef({});
  const onKey = (e, i) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    onChange(next.value);
    refs.current[next.value]?.focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((t, i) => (
        <button key={t.value} ref={(el) => (refs.current[t.value] = el)} role="tab" id={`tab-${t.value}`} aria-controls={`panel-${t.value}`}
          aria-selected={value === t.value} tabIndex={value === t.value ? 0 : -1} className="tab"
          onClick={() => onChange(t.value)} onKeyDown={(e) => onKey(e, i)}>
          {t.label}
          {t.badge ? <span className="dot-badge">{t.badge}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function TabPanel({ value, current, children }) {
  if (value !== current) return null;
  return <div role="tabpanel" id={`panel-${value}`} aria-labelledby={`tab-${value}`} className="tab-panel">{children}</div>;
}
