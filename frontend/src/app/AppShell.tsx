import { ThemeToggle } from "../components/ThemeToggle";
import { SessionLoading } from "../components/SessionLoading";
import { ProfilePopover } from "../components/ProfilePopover";
import { NotificationPopover } from "../components/NotificationPopover";
import { useLayoutEffect, type ReactNode } from "react";
import { Link, Navigate, NavLink, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Compass, ListChecks, LayoutDashboard, UserRound, Settings, MessageSquareText, Megaphone, Users, ScrollText } from "lucide-react";
import { isLightOnlyRoute, useTheme } from "./useTheme";
import { cn } from "../lib/utils";
import { useTrackedScholarships } from "./TrackedScholarshipsProvider";
import { useAuth } from "./AuthProvider";
import { canVisit, roleHome, workspaceRole, type WorkspaceRole } from "./roles";

type Props = { children: ReactNode };
const menus = {
  Student: [
    { to: "/app", label: "Dashboard", icon: LayoutDashboard },
    { to: "/scholarships", label: "Browse", icon: Compass },
    { to: "/announcements", label: "Announcements", icon: Megaphone },
    { to: "/app/tracked", label: "Tracked", icon: ListChecks },
    { to: "/app/questions", label: "Questions", icon: MessageSquareText },
    { to: "/app/profile", label: "Profile", icon: UserRound },
  ],
  Osas: [
    { to: "/osas", label: "Dashboard", icon: LayoutDashboard },
    { to: "/osas/scholarships", label: "Scholarships", icon: BookOpen },
    { to: "/osas/questions", label: "Inquiries", icon: MessageSquareText },
    { to: "/osas/announcements", label: "Announcements", icon: Megaphone },
    { to: "/osas/profile", label: "Profile", icon: UserRound },
  ],
  Admin: [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/officers", label: "Officers", icon: Users },
    { to: "/admin/students", label: "Students", icon: UserRound },
    { to: "/admin/scholarships", label: "Scholarships", icon: BookOpen },
    { to: "/admin/questions", label: "Inquiries", icon: MessageSquareText },
    { to: "/admin/audit", label: "Audit Logs", icon: ScrollText },
    { to: "/admin/settings", label: "Settings", icon: Settings },
    { to: "/admin/profile", label: "Profile", icon: UserRound },
  ],
};
const labels = { Student: "Student", Osas: "OSAS Officer", Admin: "Administrator" };
function WorkspaceLayout({ children, workspace }: Props & { workspace: WorkspaceRole }) {
  const role = workspace;
  const { logout } = useAuth();
  const { tracked, error } = useTrackedScholarships();
  const location = useLocation();
  const navigate = useNavigate();
  function signOut() {
    const request = logout(); navigate("/login", { replace: true });
    void request.catch(() => window.alert("The server could not finish signing you out. Reload to try again."));
  }
  const nav = <>{menus[role].filter(item => item.label !== "Profile").map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} aria-label={label} title={label} end={to === roleHome[role]}
    className={({ isActive }) => cn("workspace-nav-link", (isActive || (to === "/scholarships" && ["/eligibility"].includes(location.pathname))) && "workspace-nav-active")}>
    <Icon size={18} strokeWidth={1.6} aria-hidden="true" /><span className={label === "Profile" ? "sr-only" : undefined}>{label}</span>
    {to === "/app/tracked" && Object.keys(tracked).length > 0 && <span className="nav-count ml-auto font-mono text-xs">{Object.keys(tracked).length}</span>}
  </NavLink>)}</>;
  return <div className="workspace-shell" data-workspace={role}>
    <a href="#main-content" className="sr-only bg-surface p-3 focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50">Skip to main content</a>
    <div className="workspace-content">
      <header className="sticky top-0 z-40 border-b border-border bg-surface">
        <div className="workspace-topbar mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4 sm:px-6">
          <Link to={roleHome[role]} className="flex h-14 items-center gap-2 font-heading text-base font-semibold"><BookOpen size={20} className="text-accent"/>ScholarHub</Link>
          <nav aria-label={`${labels[role]} navigation`} className="workspace-desktop-nav">{nav}</nav>
          <div className="flex items-center gap-1">
            <ThemeToggle/>
            {role === "Student" && <NotificationPopover/>}
            <ProfilePopover profilePath={role === "Student" ? "/app/profile" : role === "Osas" ? "/osas/profile" : "/admin/profile"} onSignOut={signOut}/>


          </div>
        </div>
      </header>
      {role === "Student" && error && <p role="alert" className="px-6 py-3 text-sm text-danger">{error}</p>}
      {children}
      <nav aria-label="Mobile navigation" className="workspace-mobile-nav">{nav}</nav>
    </div>
  </div>;
}
export function StudentLayout(props: Props) { return <WorkspaceLayout {...props} workspace="Student"/>; }
export function OfficerLayout(props: Props) { return <WorkspaceLayout {...props} workspace="Osas"/>; }
export function AdministratorLayout(props: Props) { return <WorkspaceLayout {...props} workspace="Admin"/>; }
export function AppShell({ children }: Props) {
  const { user, loading } = useAuth(); const location = useLocation(); const { dark } = useTheme();
  useLayoutEffect(() => { document.documentElement.classList.toggle("dark", dark && !isLightOnlyRoute(location.pathname)); }, [dark, location.pathname]);
  if (["/", "/login", "/register", "/verify-email", "/forgot-password", "/reset-password"].includes(location.pathname)) return <>{children}</>;
  if (location.pathname === "/scholarships" && !user?.authenticated) return <>{children}</>;
  if (loading) return <SessionLoading/>;
  if (!user?.authenticated) return <Navigate to={`/login?returnTo=${encodeURIComponent(location.pathname + location.search)}`} replace/>;
  const role = workspaceRole(user.roles);
  if (!role) return <main id="main-content" className="p-8"><h1 className="text-xl font-semibold">Access unavailable</h1><p className="mt-3">Your account has no assigned workspace. Contact an administrator.</p></main>;
  if (location.pathname === "/home") return <Navigate to={roleHome[role]} replace/>;
  if (!canVisit(role, location.pathname)) return <Navigate to={roleHome[role]} replace/>;
  return role === "Admin" ? <AdministratorLayout>{children}</AdministratorLayout> : role === "Osas" ? <OfficerLayout>{children}</OfficerLayout> : <StudentLayout>{children}</StudentLayout>;
}
