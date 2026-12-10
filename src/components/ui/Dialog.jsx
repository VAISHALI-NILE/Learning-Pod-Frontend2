import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button, IconButton } from "./primitives";

// Accessible modal dialog: focus trap, Escape to close, restores focus.
export function Dialog({ open, onClose, title, description, children, footer, size }) {
  const ref = useRef(null);
  const titleId = useId();
  const descId = useId();
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const node = ref.current;
    const focusables = () => node.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])');
    const first = [...focusables()].find((el) => !el.classList.contains("dialog-close")) || focusables()[0];
    first?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); }
      if (e.key === "Tab") {
        const els = [...focusables()];
        if (!els.length) return;
        const firstEl = els[0], last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); firstEl.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="dialog-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className={`dialog ${size || ""}`} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descId : undefined}>
        <div className="dialog-head">
          <div style={{ flex: 1 }}>
            <h2 id={titleId}>{title}</h2>
            {description && <p id={descId} className="muted small" style={{ marginTop: 4 }}>{description}</p>}
          </div>
          <IconButton className="dialog-close" label="Close" icon={X} onClick={onClose} />
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, children, confirmLabel = "Confirm", tone = "danger" }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { await onConfirm(); onClose(); } catch { /* caller shows the error */ } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onClose={onClose} title={title} size="sm" footer={
      <>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant={tone === "danger" ? "danger" : "primary"} loading={busy} onClick={run}>{confirmLabel}</Button>
      </>
    }>
      <div className="muted small">{children}</div>
    </Dialog>
  );
}
