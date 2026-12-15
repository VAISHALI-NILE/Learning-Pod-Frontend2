import { useDocumentTitle } from "../lib/hooks";
import { Button, Logo } from "../components/ui/primitives";
import { useAuth } from "../lib/auth";

export default function NotFound() {
  useDocumentTitle("Page not found");
  const { status } = useAuth();
  return (
    <div className="fullpage">
      <Logo withText={false} size={48} />
      <h1>This page wandered off</h1>
      <p className="muted">The link may be broken, or the page was moved.</p>
      <Button variant="primary" to={status === "authed" ? "/dashboard" : "/"}>Go home</Button>
    </div>
  );
}
