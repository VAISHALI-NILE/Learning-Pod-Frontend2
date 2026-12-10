import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/auth";
import { Button, Logo, Spinner } from "../ui/primitives";

function FullPage({ children }) {
  return <div className="fullpage">{children}</div>;
}

export function RequireAuth() {
  const { status, retry } = useAuth();
  const location = useLocation();
  if (status === "loading") return <FullPage><Logo withText={false} size={40} /><Spinner /></FullPage>;
  if (status === "error") {
    return (
      <FullPage>
        <Logo withText={false} size={40} />
        <p className="muted">We couldn't reach Learning Pod. Check your connection.</p>
        <Button onClick={retry}>Try again</Button>
      </FullPage>
    );
  }
  if (status !== "authed") return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

export function RequireGuest() {
  const { status, user } = useAuth();
  if (status === "loading") return <FullPage><Spinner /></FullPage>;
  if (status === "authed") return <Navigate to={user.onboarded ? "/dashboard" : "/onboarding"} replace />;
  return <Outlet />;
}
