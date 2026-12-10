import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, Trash2 } from "lucide-react";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useDocumentTitle } from "../lib/hooks";
import { ACADEMIC_LEVELS, SUGGESTED_INTERESTS } from "../lib/constants";
import { Alert, Avatar, Button, Logo, SelectField, Switch, TextField } from "../components/ui/primitives";
import { TagInput } from "../components/ui/TagInput";
import { useToast } from "../components/ui/Toast";

export function AvatarPicker({ user, onChange }) {
  const toast = useToast();
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const upload = async (file) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return toast.error("Use a PNG, JPG or WebP image.");
    if (file.size > 1024 * 1024) return toast.error("Images can be up to 1 MB.");
    setBusy(true);
    try {
      const form = new FormData();
      form.append("avatar", file);
      const d = await api.upload("/api/users/me/avatar", form, "PUT");
      onChange(d.user);
      toast.success("Photo updated.");
    } catch (e) { toast.error(e.message); } finally { setBusy(false); if (ref.current) ref.current.value = ""; }
  };
  const remove = async () => {
    setBusy(true);
    try { const d = await api.del("/api/users/me/avatar"); onChange(d.user); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="row" style={{ gap: 16 }}>
      <Avatar user={user} size={72} />
      <div className="stack-sm">
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" id="avatar-input" onChange={(e) => upload(e.target.files?.[0])} />
        <div className="row-wrap">
          <label htmlFor="avatar-input" className="btn btn-sm" aria-disabled={busy}><Camera aria-hidden="true" /> {user.avatar_url ? "Change photo" : "Add photo"}</label>
          {user.avatar_url && <Button size="sm" variant="ghost" icon={Trash2} onClick={remove} disabled={busy}>Remove</Button>}
        </div>
        <span className="xs muted">PNG, JPG or WebP, up to 1 MB. Optional.</span>
      </div>
    </div>
  );
}

export default function Onboarding() {
  useDocumentTitle("Set up your profile");
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [v, setV] = useState({
    institution: user.institution || "", academic_level: user.academic_level || "", interests: user.interests || [],
    bio: user.bio || "", show_institution: user.show_institution, discoverable: user.discoverable,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));

  const finish = async (skip) => {
    setBusy(true); setError("");
    try {
      const body = skip ? { onboarded: true } : { ...v, onboarded: true };
      const d = await api.patch("/api/users/me", body);
      setUser(d.user);
      navigate(v.interests.length && !skip ? "/discover" : "/dashboard", { replace: true });
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <div className="onboarding">
      <header className="onboarding-head"><Logo /><Button variant="ghost" size="sm" onClick={() => finish(true)} disabled={busy}>Skip for now</Button></header>
      <main id="main" className="onboarding-main">
        <div className="steps" aria-label={`Step ${step + 1} of 2`}><span className={step >= 0 ? "on" : ""} /><span className={step >= 1 ? "on" : ""} /></div>
        <h1>{step === 0 ? `Welcome, ${user.first_name}! What are you studying?` : "Tell other students a little about you"}</h1>
        <p className="muted">{step === 0 ? "We'll use this to suggest pods that fit. You can change it any time." : "Everything here is optional and you control who sees it."}</p>
        <div className="card card-pad stack" style={{ marginTop: 24 }}>
          {error && <Alert tone="error">{error}</Alert>}
          {step === 0 ? (
            <>
              <TagInput label="Subjects and topics you're interested in" value={v.interests} onChange={set("interests")} max={12} suggestions={SUGGESTED_INTERESTS} placeholder="e.g. calculus" />
              <div className="form-grid">
                <SelectField label="Academic level" optional value={v.academic_level} onChange={set("academic_level")}>
                  <option value="">Choose…</option>
                  {ACADEMIC_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </SelectField>
                <TextField label="School or university" optional value={v.institution} onChange={set("institution")} maxLength={120} placeholder="e.g. University of Leeds" />
              </div>
              <div className="row" style={{ justifyContent: "flex-end" }}><Button variant="primary" onClick={() => setStep(1)}>Continue</Button></div>
            </>
          ) : (
            <>
              <AvatarPicker user={user} onChange={setUser} />
              <TextField label="Short bio" optional multiline rows={3} maxLength={400} value={v.bio} onChange={set("bio")}
                placeholder="e.g. Second-year biology student, prepping for MCAT. Happy to explain anatomy!" hint={`${400 - v.bio.length} characters left`} />
              <div className="stack-sm panel">
                <Switch label="Show me in the student directory" description="Other students can find your profile and invite you to pods." checked={v.discoverable} onChange={set("discoverable")} />
                <Switch label="Show my school on my profile" checked={v.show_institution} onChange={set("show_institution")} />
              </div>
              <div className="row"><Button variant="ghost" onClick={() => setStep(0)}>Back</Button><div className="spacer" /><Button variant="primary" loading={busy} onClick={() => finish(false)}>Finish setup</Button></div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
