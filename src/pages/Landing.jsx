import { Link, Navigate } from "react-router-dom";
import { CalendarCheck, Compass, MessagesSquare, ShieldCheck, Users, FolderOpen } from "lucide-react";
import { useAuth } from "../lib/auth";
import { useDocumentTitle } from "../lib/hooks";
import { Button, Logo, Peas } from "../components/ui/primitives";

const STEPS = [
  { icon: Compass, title: "Find your pod", text: "Search study pods by subject, course or topic, or start your own in a minute." },
  { icon: CalendarCheck, title: "Show up together", text: "Schedule sessions in everyone's local time, RSVP, and check in when you study." },
  { icon: MessagesSquare, title: "Keep each other going", text: "Ask questions, share notes and links, and see what your pod is working on." },
];

export default function Landing() {
  useDocumentTitle();
  const { status } = useAuth();
  if (status === "authed") return <Navigate to="/dashboard" replace />;
  return (
    <div className="landing">
      <header className="landing-nav">
        <Logo />
        <nav className="row">
          <Link to="/login" className="btn btn-ghost">Sign in</Link>
          <Button variant="primary" to="/signup">Get started</Button>
        </nav>
      </header>

      <main id="main">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Collaborative learning for students</p>
            <h1>Study with people who keep you going.</h1>
            <p className="hero-lede">Learning Pod helps you find a small group studying the same thing, meet regularly, and build a study habit that sticks.</p>
            <div className="row-wrap">
              <Button variant="primary" size="lg" to="/signup">Create your free account</Button>
              <Button size="lg" variant="ghost" to="/login">I already have an account</Button>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="hero-card">
              <div className="row"><span className="eyebrow">Mathematics</span><div className="spacer" /><span className="chip chip-green">Open</span></div>
              <h3>Linear Algebra Night Owls</h3>
              <p className="small muted">Weekly problem sets and midterm prep for MATH 201.</p>
              <div className="row"><Peas count={5} max={8} /><span className="xs muted" style={{ whiteSpace: "nowrap" }}>Tue &amp; Thu, 7pm</span></div>
            </div>
            <div className="hero-card hero-card-session">
              <div className="session-date"><span className="session-month">Thu</span><span className="session-day">12</span></div>
              <div>
                <span className="chip chip-accent">Starting soon</span>
                <h4 style={{ marginTop: 6 }}>Eigenvalues review</h4>
                <p className="xs muted">7:00 to 8:30 PM · 4 going</p>
              </div>
            </div>
          </div>
        </section>

        <section className="how" aria-labelledby="how-h">
          <h2 id="how-h">How it works</h2>
          <div className="how-grid">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <article key={title} className="how-step">
                <span className="how-num">{i + 1}</span>
                <Icon aria-hidden="true" />
                <h3>{title}</h3>
                <p className="muted">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="pillars" aria-label="What you get">
          <div><Users aria-hidden="true" /><h3>Small by design</h3><p className="muted small">Pods have a member limit so everyone knows each other and shows up.</p></div>
          <div><FolderOpen aria-hidden="true" /><h3>One shared shelf</h3><p className="muted small">Notes, slides, past papers and links, organised in folders.</p></div>
          <div><ShieldCheck aria-hidden="true" /><h3>Private when you want</h3><p className="muted small">Private pods are invite-only. Your email is never shown to other students.</p></div>
        </section>

        <section className="cta">
          <h2>Your next study session is a pod away.</h2>
          <Button variant="primary" size="lg" to="/signup">Get started, it's free</Button>
        </section>
      </main>

      <footer className="landing-foot">
        <Logo size={24} />
        <span className="small muted">© {new Date().getFullYear()} Learning Pod</span>
      </footer>
    </div>
  );
}
