import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useDocumentTitle } from "../lib/hooks";
import { ACADEMIC_LEVELS, SUGGESTED_INTERESTS } from "../lib/constants";
import { Alert, Button, PageHeader, SelectField, Switch, TextField } from "../components/ui/primitives";
import { TagInput } from "../components/ui/TagInput";
import { ConfirmDialog } from "../components/ui/Dialog";
import { useToast } from "../components/ui/Toast";
import { AvatarPicker } from "./Onboarding";

function ProfileForm() {
  const { user, setUser } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [v, setV] = useState({
    first_name: user.first_name, last_name: user.last_name, institution: user.institution, academic_level: user.academic_level,
    bio: user.bio, interests: user.interests, show_institution: user.show_institution, discoverable: user.discoverable,
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));
  const save = async (e) => {
    e.preventDefault();
    const found = {};
    if (!v.first_name.trim()) found.first_name = "First name is required";
    if (!v.last_name.trim()) found.last_name = "Last name is required";
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const d = await api.patch("/api/users/me", { ...v, onboarded: true });
      setUser(d.user);
      qc.invalidateQueries({ queryKey: ["profile", user.id] });
      toast.success("Profile saved.");
    } catch (err) { setErrors({ ...err.fields, _: err.message }); } finally { setBusy(false); }
  };
  return (
    <form className="card card-pad stack" onSubmit={save} noValidate aria-labelledby="profile-h">
      <h2 id="profile-h" className="h-card">Profile</h2>
      {errors._ && <Alert tone="error">{errors._}</Alert>}
      <AvatarPicker user={user} onChange={setUser} />
      <div className="form-grid">
        <TextField label="First name" value={v.first_name} onChange={set("first_name")} error={errors.first_name} maxLength={60} autoComplete="given-name" />
        <TextField label="Last name" value={v.last_name} onChange={set("last_name")} error={errors.last_name} maxLength={60} autoComplete="family-name" />
        <SelectField label="Academic level" optional value={v.academic_level} onChange={set("academic_level")}>
          <option value="">Not specified</option>
          {ACADEMIC_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
        </SelectField>
        <TextField label="School or university" optional value={v.institution} onChange={set("institution")} maxLength={120} />
      </div>
      <TextField label="Bio" optional multiline rows={3} maxLength={400} value={v.bio} onChange={set("bio")} hint={`${400 - v.bio.length} characters left`} error={errors.bio} />
      <TagInput label="Interests" value={v.interests} onChange={set("interests")} max={12} suggestions={SUGGESTED_INTERESTS} error={errors.interests} />
      <div className="panel stack-sm">
        <p className="field-label">Privacy</p>
        <Switch label="Show me in the student directory" description="When off, only people in your pods can see your profile." checked={v.discoverable} onChange={set("discoverable")} />
        <Switch label="Show my school on my profile" checked={v.show_institution} onChange={set("show_institution")} />
        <p className="xs muted">Your email address is never shown to other students.</p>
      </div>
      <div className="row" style={{ justifyContent: "flex-end" }}><Button type="submit" variant="primary" loading={busy}>Save profile</Button></div>
    </form>
  );
}

function PasswordForm() {
  const { replaceToken } = useAuth();
  const toast = useToast();
  const [v, setV] = useState({ current_password: "", new_password: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    const found = {};
    if (!v.current_password) found.current_password = "Enter your current password";
    if (v.new_password.length < 8 || !/[A-Za-z]/.test(v.new_password) || !/\d/.test(v.new_password)) found.new_password = "At least 8 characters with a letter and a number";
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const d = await api.post("/api/auth/change-password", v);
      replaceToken(d.token);
      setV({ current_password: "", new_password: "" });
      toast.success("Password changed. Other devices were signed out.");
    } catch (err) { setErrors({ ...err.fields, _: err.fields?.current_password ? undefined : err.message }); } finally { setBusy(false); }
  };
  return (
    <form className="card card-pad stack" onSubmit={save} noValidate aria-labelledby="pw-h">
      <h2 id="pw-h" className="h-card">Password</h2>
      {errors._ && <Alert tone="error">{errors._}</Alert>}
      <div className="form-grid">
        <TextField label="Current password" type="password" autoComplete="current-password" value={v.current_password} onChange={(e) => setV({ ...v, current_password: e.target.value })} error={errors.current_password} />
        <TextField label="New password" type="password" autoComplete="new-password" value={v.new_password} onChange={(e) => setV({ ...v, new_password: e.target.value })} error={errors.new_password} />
      </div>
      <div className="row" style={{ justifyContent: "flex-end" }}><Button type="submit" loading={busy}>Change password</Button></div>
    </form>
  );
}

function Sessions() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  return (
    <section className="card card-pad stack-sm" aria-labelledby="sess-h">
      <h2 id="sess-h" className="h-card">Signed-in devices</h2>
      <p className="small muted">Signed in on a shared or lost device? Sign out everywhere, including here.</p>
      <div><Button variant="danger-ghost" onClick={() => setOpen(true)}>Sign out on all devices</Button></div>
      <ConfirmDialog open={open} onClose={() => setOpen(false)} title="Sign out everywhere?" confirmLabel="Sign out everywhere"
        onConfirm={async () => {
          try { await api.post("/api/auth/logout-all"); } catch (e) { toast.error(e.message); throw e; }
          logout(); navigate("/login", { replace: true });
        }}>
        You'll need to sign in again on every device.
      </ConfirmDialog>
    </section>
  );
}

export default function Settings() {
  useDocumentTitle("Settings");
  const { user } = useAuth();
  return (
    <div className="page narrow">
      <PageHeader title="Settings" description={`Signed in as ${user.email}`} />
      <ProfileForm />
      <PasswordForm />
      <Sessions />
    </div>
  );
}
