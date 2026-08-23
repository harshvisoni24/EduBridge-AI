import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  MessageCircleQuestion,
  Dumbbell,
  TrendingUp,
  History,
  Settings,
  LogOut,
} from "lucide-react";
import { Wordmark } from "@/components/shared/BridgeMark";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/student", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/student/tutor", label: "AI Tutor", icon: MessageCircleQuestion },
  { to: "/student/practice", label: "Practice", icon: Dumbbell },
  { to: "/student/progress", label: "My Progress", icon: TrendingUp },
  { to: "/student/history", label: "Doubt History", icon: History },
  { to: "/student/settings", label: "Settings", icon: Settings },
];

export function StudentLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <div className="flex">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-card md:flex">
          <div className="flex h-16 items-center px-6">
            <Wordmark />
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-border p-4">
            <div className="flex items-center gap-3 rounded-lg px-2 py-2">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-white"
                style={{ backgroundColor: user?.studentProfile?.avatarColor ?? "#4F46E5" }}
              >
                {user?.fullName?.charAt(0) ?? "S"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{user?.fullName}</p>
                <p className="truncate text-xs text-muted-foreground">Student</p>
              </div>
              <button
                onClick={logout}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                aria-label="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        <div className="flex-1 md:ml-64">
          <MobileTopBar navItems={navItems} onLogout={logout} />
          <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

function MobileTopBar({
  navItems,
  onLogout,
}: {
  navItems: { to: string; label: string; icon: any; end?: boolean }[];
  onLogout: () => void;
}) {
  return (
    <div className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-card/95 px-4 py-3 backdrop-blur md:hidden">
      <Wordmark className="[&>span]:text-base" />
      <div className="flex items-center gap-1 overflow-x-auto">
        {navItems.slice(0, 4).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                isActive ? "bg-primary/10 text-primary" : "text-muted-foreground"
              )
            }
          >
            <item.icon className="h-4 w-4" />
          </NavLink>
        ))}
        <button onClick={onLogout} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
