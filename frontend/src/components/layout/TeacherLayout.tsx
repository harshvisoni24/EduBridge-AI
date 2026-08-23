import { NavLink, Outlet } from "react-router-dom";
import { LayoutGrid, Users, AlertTriangle, Lightbulb, LogOut } from "lucide-react";
import { Wordmark } from "@/components/shared/BridgeMark";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/teacher", label: "Overview", icon: LayoutGrid, end: true },
  { to: "/teacher/students", label: "Students", icon: Users },
  { to: "/teacher/risk", label: "Risk Insights", icon: AlertTriangle },
  { to: "/teacher/misconceptions", label: "Misconceptions", icon: Lightbulb },
];

export function TeacherLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-secondary/40">
      <div className="flex">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-foreground md:flex">
          <div className="flex h-16 items-center px-6">
            <Wordmark className="[&>span]:text-primary-foreground [&>span]:font-semibold" />
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary-foreground/10 text-primary-foreground"
                      : "text-primary-foreground/60 hover:bg-primary-foreground/5 hover:text-primary-foreground/90"
                  )
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-primary-foreground/10 p-4">
            <div className="flex items-center gap-3 rounded-md px-2 py-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                {user?.fullName?.charAt(0) ?? "T"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-primary-foreground">{user?.fullName}</p>
                <p className="truncate text-xs text-primary-foreground/50">Teacher</p>
              </div>
              <button
                onClick={logout}
                className="rounded-md p-1.5 text-primary-foreground/50 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                aria-label="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        <div className="flex-1 md:ml-60">
          <div className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-foreground px-4 py-3 backdrop-blur md:hidden">
            <Wordmark className="[&>span]:text-primary-foreground [&>span]:text-base" />
            <button onClick={logout} className="text-primary-foreground/70">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
