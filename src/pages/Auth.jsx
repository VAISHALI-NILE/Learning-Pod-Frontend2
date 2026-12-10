import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, MailCheck } from "lucide-react";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useDocumentTitle } from "../lib/hooks";
import { Alert, Button, Field, Logo, TextField } from "../components/ui/primitives";

function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-side" aria-hidden="true">
        <Link to="/" className="auth-logo"><Logo /></Link>
        <div className="auth-quote">
          <div className="auth-peas"><span /><span /><span /><span className="pea-off" /></div>
          <p>Small groups. Regular sessions. Steady progress.</p>
        </div>
      </div>
      <main className="auth-main" id="main">
        <Link to="/" className="auth-logo-mobile" aria-label="Learning Pod home"><Logo /></Link>
        <div className="auth-card">
          <h1>{title}</h1>
          {subtitle && <p className="muted" style={{ marginTop: 6 }}>{subtitle}</p>}
          <div style={{ marginTop: 24 }}>{children}</div>
        </div>
        {footer && <p className="auth-footer small muted">{footer}</p>}
      </main>
    </div>
  );
}

function PasswordField({ label, value, onChange, error, autoComplete, hint, name = "password" }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} error={error} hint={hint}>
      {(a11y) => (
        <div className="password-wrap">
          <input className="input" type={show ? "text" : "password"} name={name} value={value} onChange={onChange} autoComplete={autoComplete} {...a11y} />
          <button type="button" className="password-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      )}
    </Field>
  );
}

const pwHint = "At least 8 characters, with a letter and a number.";
function checkPassword(p) {
  if (p.length < 8) return "Use at least 8 characters";
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return "Include at least one letter and one number";
  return "";
}

export function Login() {
  useDocumentTitle("Sign in");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [v, setV] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!v.email || !v.password) return setError("Enter your email and password.");
    setBusy(true); setError("");
    try {
      const user = await login(v.email.trim(), v.password);
      navigate(location.state?.from || (user.onboarded ? "/dashboard" : "/onboarding"), { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to get back to your pods." footer={<>New to Learning Pod? <Link to="/signup">Create an account</Link></>}>
      <form className="stack" onSubmit={submit} noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        <TextField label="Email" type="email" name="email" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
        <PasswordField label="Password" autoComplete="current-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
        <div style={{ textAlign: "right", marginTop: -6 }}><Link to="/forgot-password" className="small">Forgot password?</Link></div>
        <Button type="submit" variant="primary" size="lg" block loading={busy}>Sign in</Button>
      </form>
    </AuthLayout>
  );
}

export function Signup() {
  useDocumentTitle("Create your account");
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [v, setV] = useState({ first_name: "", last_name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!v.first_name.trim()) found.first_name = "First name is required";
    if (!v.last_name.trim()) found.last_name = "Last name is required";
    if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) found.email = "Enter a valid email address";
    const pw = checkPassword(v.password);
    if (pw) found.password = pw;
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await signup({ ...v, email: v.email.trim() });
      navigate("/onboarding", { replace: true });
    } catch (err) {
      setErrors({ ...err.fields, _: err.message });
      setBusy(false);
    }
  };
  return (
    <AuthLayout title="Create your account" subtitle="Free for students. Takes under a minute." footer={<>Already have an account? <Link to="/login">Sign in</Link></>}>
      <form className="stack" onSubmit={submit} noValidate>
        {errors._ && <Alert tone="error">{errors._}{errors._.includes("already exists") && <> <Link to="/login">Sign in instead</Link></>}</Alert>}
        <div className="form-grid">
          <TextField label="First name" name="first_name" autoComplete="given-name" value={v.first_name} onChange={set("first_name")} error={errors.first_name} maxLength={60} />
          <TextField label="Last name" name="last_name" autoComplete="family-name" value={v.last_name} onChange={set("last_name")} error={errors.last_name} maxLength={60} />
        </div>
        <TextField label="Email" type="email" name="email" autoComplete="email" value={v.email} onChange={set("email")} error={errors.email}
          hint="Used to sign in. Never shown to other students." />
        <PasswordField label="Password" autoComplete="new-password" value={v.password} onChange={set("password")} error={errors.password} hint={pwHint} />
        <Button type="submit" variant="primary" size="lg" block loading={busy}>Create account</Button>
      </form>
    </AuthLayout>
  );
}

export function ForgotPassword() {
  useDocumentTitle("Reset your password");
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ busy: false, done: null, error: "" });
  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setState({ ...state, error: "Enter a valid email address" });
    setState({ busy: true, done: null, error: "" });
    try {
      const res = await api.post("/api/auth/forgot-password", { email: email.trim() });
      setState({ busy: false, done: res, error: "" });
    } catch (err) {
      setState({ busy: false, done: null, error: err.message });
    }
  };
  return (
    <AuthLayout title="Forgot your password?" subtitle="We'll email you a link to choose a new one." footer={<Link to="/login"><ArrowLeft size={14} style={{ verticalAlign: -2 }} /> Back to sign in</Link>}>
      {state.done ? (
        <div className="stack">
          <Alert tone="success"><MailCheck size={16} style={{ display: "none" }} />{state.done.message} Check your inbox and spam folder. The link expires in 1 hour.</Alert>
          {state.done.email_enabled === false && (
            <Alert tone="warn">Email delivery isn't configured on this server yet, so the message can't be sent. Please contact the site administrator.</Alert>
          )}
        </div>
      ) : (
        <form className="stack" onSubmit={submit} noValidate>
          <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={state.error} />
          <Button type="submit" variant="primary" size="lg" block loading={state.busy}>Send reset link</Button>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPassword() {
  useDocumentTitle("Choose a new password");
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [state, setState] = useState({ busy: false, error: "", field: "" });
  const submit = async (e) => {
    e.preventDefault();
    const field = checkPassword(pw);
    if (field) return setState({ busy: false, error: "", field });
    setState({ busy: true, error: "", field: "" });
    try {
      await api.post("/api/auth/reset-password", { token, password: pw });
      navigate("/login", { replace: true, state: { reset: true } });
    } catch (err) {
      setState({ busy: false, error: err.message, field: err.fields?.password || "" });
    }
  };
  if (!token) {
    return (
      <AuthLayout title="Reset link missing" footer={<Link to="/login">Back to sign in</Link>}>
        <Alert tone="error">This page needs the link from your reset email. <Link to="/forgot-password">Request a new link</Link>.</Alert>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Choose a new password" subtitle="You'll be signed out on other devices.">
      <form className="stack" onSubmit={submit} noValidate>
        {state.error && <Alert tone="error">{state.error} {state.error.includes("expired") && <Link to="/forgot-password">Request a new link</Link>}</Alert>}
        <PasswordField label="New password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} error={state.field} hint={pwHint} />
        <Button type="submit" variant="primary" size="lg" block loading={state.busy}>Update password</Button>
      </form>
    </AuthLayout>
  );
}
