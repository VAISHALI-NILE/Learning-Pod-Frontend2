import { useCallback, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bell, CalendarDays, Compass, Home, LogOut, Plus, Settings, User, Users } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { api } from "../../lib/api";
import { useOnClickOutside } from "../../lib/hooks";
import { Avatar, Button, Logo } from "../ui/primitives";

const NAV = [
  { to: "/dashboard", label: "Home", icon: Home },
  { to: "/discover", label: "Discover", icon: Compass },
  { to: "/schedule", label: "Schedule", icon: CalendarDays },
  { to: "/people", label: "Students", icon: Users },
];

function useUnread() {
  return useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: () => api.get("/api/notifications/unread-count"),
    refetchInterval: 60000,
    select: (d) => d.unread,
  });
}

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useOnClickOutside(close);
  const navigate = useNavigate();
  return (
    <div className="user-menu" ref={ref}>
      <button className="user-menu-trigger" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Avatar user={user} size={34} />
        <span className="sr-only">Account menu</span>
      </button>
      {open && (
        <div className="menu" role="menu">
          <div style={{ padding: "8px 10px 10px" }}>
            <strong className="small" style={{ display: "block" }}>{user.name}</strong>
            <span className="xs muted">{user.email}</span>
          </div>
          <Link role="menuitem" className="menu-item" to={`/u/${user.id}`} onClick={close}><User /> My profile</Link>
          <Link role="menuitem" className="menu-item" to="/settings" onClick={close}><Settings /> Settings</Link>
          <hr className="divider" style={{ margin: "6px 0" }} />
          <button role="menuitem" className="menu-item" onClick={() => { close(); logout(); navigate("/login", { replace: true }); }}>
            <LogOut /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function AppShell() {
  const { data: unread = 0 } = useUnread();
  return (
    <div className="shell">
      <a href="#main" className="skip-link">Skip to content</a>
      <aside className="sidebar" aria-label="Primary">
        <Link to="/dashboard" className="sidebar-logo" aria-label="Learning Pod home"><Logo /></Link>
        <nav className="sidebar-nav">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className="nav-link"><Icon aria-hidden="true" /> {label}</NavLink>
          ))}
          <NavLink to="/notifications" className="nav-link">
            <Bell aria-hidden="true" /> Notifications
            {unread > 0 && <span className="dot-badge" aria-label={`${unread} unread`}>{unread > 99 ? "99+" : unread}</span>}
          </NavLink>
        </nav>
        <div className="sidebar-foot">
          <Button variant="primary" block icon={Plus} to="/pods/new">New pod</Button>
        </div>
      </aside>

      <div className="shell-main">
        <header className="topbar">
          <Link to="/dashboard" className="topbar-logo" aria-label="Learning Pod home"><Logo size={28} /></Link>
          <div className="spacer" />
          <Button variant="soft" size="sm" icon={Plus} to="/pods/new" className="topbar-new">New pod</Button>
          <NavLink to="/notifications" className="topbar-bell" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
            <Bell aria-hidden="true" />
            {unread > 0 && <span className="bell-dot" />}
          </NavLink>
          <UserMenu />
        </header>
        <main id="main" className="content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Primary">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className="bottom-link"><Icon aria-hidden="true" /><span>{label}</span></NavLink>
        ))}
        <NavLink to="/pods/new" className="bottom-link"><Plus aria-hidden="true" /><span>New pod</span></NavLink>
      </nav>
    </div>
  );
}
