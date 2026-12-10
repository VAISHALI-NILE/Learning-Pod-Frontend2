import { forwardRef, useId } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, Info, RefreshCw, TriangleAlert } from "lucide-react";
import { assetUrl } from "../../lib/api";
import { initials } from "../../lib/format";

export function Spinner({ label = "Loading" }) {
  return <span className="spinner" role="status" aria-label={label} />;
}

export const Button = forwardRef(function Button(
  { variant = "default", size, block, loading, children, className = "", to, icon: Icon, type = "button", ...rest },
  ref,
) {
  const cls = ["btn", variant !== "default" && `btn-${variant}`, size && `btn-${size}`, block && "btn-block", className].filter(Boolean).join(" ");
  const content = (
    <>
      {loading ? <Spinner label="Working" /> : Icon ? <Icon aria-hidden="true" /> : null}
      {children}
    </>
  );
  if (to) return <Link ref={ref} to={to} className={cls} {...rest}>{content}</Link>;
  return (
    <button ref={ref} type={type} className={cls} disabled={loading || rest.disabled} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
});

export function IconButton({ label, icon: Icon, className = "", variant = "ghost", ...rest }) {
  return (
    <button type="button" className={`btn btn-${variant} icon-btn ${className}`} aria-label={label} title={label} {...rest}>
      <Icon aria-hidden="true" />
    </button>
  );
}

// Field wraps a control with an accessible label, hint and error message.
export function Field({ label, hint, error, optional, children, className = "" }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`field ${className}`}>
      {label && (
        <label className="field-label" htmlFor={id}>
          {label}
          {optional && <span className="optional">(optional)</span>}
        </label>
      )}
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? "true" : undefined })}
      {hint && !error && <p id={hintId} className="field-hint">{hint}</p>}
      {error && <p id={errId} className="field-error" role="alert">{error}</p>}
    </div>
  );
}

export function TextField({ label, hint, error, optional, className, multiline, ...input }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional} className={className}>
      {(a11y) => (multiline ? <textarea className="textarea" {...a11y} {...input} /> : <input className="input" {...a11y} {...input} />)}
    </Field>
  );
}

export function SelectField({ label, hint, error, optional, className, children, ...input }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional} className={className}>
      {(a11y) => <select className="select" {...a11y} {...input}>{children}</select>}
    </Field>
  );
}

export function Switch({ label, description, checked, onChange, ...rest }) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} {...rest} />
      <span>
        <strong className="small" style={{ display: "block" }}>{label}</strong>
        {description && <span className="xs muted">{description}</span>}
      </span>
    </label>
  );
}

export function Chip({ children, tone, icon: Icon, className = "", ...rest }) {
  return (
    <span className={`chip ${tone ? `chip-${tone}` : ""} ${className}`} {...rest}>
      {Icon && <Icon aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Avatar({ user, size = 36 }) {
  const name = user?.name || `${user?.first_name || ""} ${user?.last_name || ""}`;
  const src = assetUrl(user?.avatar_url);
  // Deterministic soft background per user for initials avatars.
  const tones = ["#e4f4eb", "#eceafb", "#fbf1dc", "#e6eef7", "#f4e6ee"];
  const tone = tones[(user?.id || name).split("").reduce((a, c) => a + c.charCodeAt(0), 0) % tones.length];
  return (
    <span className="avatar" style={{ "--size": `${size}px`, background: src ? undefined : tone }} aria-hidden={!src}>
      {src ? <img src={src} alt={name ? `${name}` : ""} loading="lazy" /> : initials(name)}
    </span>
  );
}

export function AvatarStack({ users = [], max = 4, size = 28 }) {
  return (
    <span className="avatar-stack">
      {users.slice(0, max).map((u) => <Avatar key={u.id} user={u} size={size} />)}
    </span>
  );
}

// The "peas in a pod" capacity indicator: filled peas are members.
export function Peas({ count, max, showLabel = true }) {
  const slots = Math.min(max || count, 8);
  const filled = max ? Math.max(count > 0 ? 1 : 0, Math.round((count / max) * slots)) : Math.min(count, 8);
  return (
    <span className="peas" aria-label={max ? `${count} of ${max} members` : `${count} members`} role="img">
      {Array.from({ length: slots }).map((_, i) => <span key={i} className={`pea ${i < filled ? "" : "pea-off"}`} />)}
      {showLabel && <span className="peas-label" aria-hidden="true">{count}{max ? `/${max}` : ""}</span>}
    </span>
  );
}

export function Skeleton({ h = 16, w = "100%", r, style }) {
  return <span className="skeleton" aria-hidden="true" style={{ display: "block", height: h, width: w, borderRadius: r, ...style }} />;
}

export function EmptyState({ icon: Icon, title, children, action, compact }) {
  return (
    <div className={`empty ${compact ? "compact" : ""}`}>
      {Icon && <span className="empty-icon"><Icon aria-hidden="true" /></span>}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = "We couldn't load this" }) {
  return (
    <div className="empty compact" role="alert">
      <span className="empty-icon" style={{ background: "var(--danger-soft)", color: "var(--danger)" }}><AlertCircle aria-hidden="true" /></span>
      <h3>{error?.status === 404 ? "Not found" : title}</h3>
      <p>{error?.message || "Please try again in a moment."}</p>
      {onRetry && error?.status !== 404 && <Button icon={RefreshCw} onClick={onRetry}>Try again</Button>}
    </div>
  );
}

const ALERT_ICONS = { error: AlertCircle, info: Info, success: CheckCircle2, warn: TriangleAlert };
export function Alert({ tone = "info", children }) {
  const Icon = ALERT_ICONS[tone];
  return (
    <div className={`alert alert-${tone}`} role={tone === "error" ? "alert" : "status"}>
      <Icon aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function Logo({ size = 32, withText = true }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M6 22c0-8.5 7.2-15.5 17-15.5 4.8 0 9 1.4 11 3.2-1 11.6-9.6 21.8-20 21.8C9.4 31.5 6 27.4 6 22Z" fill="#635BDB" />
        <path d="M9 30.5c4-1 9.5-5.4 13-11" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <circle cx="15" cy="20.5" r="3.2" fill="#8CCFAD" />
        <circle cx="21.5" cy="16.5" r="3.2" fill="#8CCFAD" />
        <circle cx="27.5" cy="13" r="3.2" fill="#8CCFAD" />
      </svg>
      {withText && <span className="logo-text">Learning Pod</span>}
    </span>
  );
}

export function PageHeader({ title, description, actions, eyebrow }) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="muted page-desc">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}
