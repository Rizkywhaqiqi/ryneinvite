import { useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { LogOut, Menu, Moon, Sun, type LucideIcon } from "lucide-react";
import { Logo, DemoBanner } from "@/components/shared";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useSession } from "@/hooks/useSession";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

export interface NavItem { label: string; href: string; icon: LucideIcon; end?: boolean; testId: string }
export interface NavGroup { title?: string; items: NavItem[] }

function SideNav({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  return (
    <nav className="space-y-6" aria-label="Navigasi aplikasi">
      {groups.map((g, i) => (
        <div key={g.title ?? i}>
          {g.title && <p className="mb-2 px-3 text-[0.65rem] font-semibold tracking-[0.18em] text-muted-foreground uppercase">{g.title}</p>}
          <ul className="space-y-0.5">
            {g.items.map((it) => (
              <li key={it.href}>
                <NavLink
                  to={it.href} end={it.end} onClick={onNavigate} data-testid={it.testId}
                  className={({ isActive }) => cn(
                    "flex items-center gap-3 rounded-sm px-3 py-2 text-sm transition-colors",
                    isActive ? "bg-accent font-medium text-accent-foreground" : "text-foreground/75 hover:bg-muted hover:text-foreground",
                  )}
                >
                  <it.icon className="h-4 w-4 shrink-0" />
                  {it.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function WorkspaceLayout({ groups, mobileNav, role, badge, children }: { groups: NavGroup[]; mobileNav?: NavItem[]; role: Role; badge: string; children?: ReactNode }) {
  const session = useSession();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  // Frontend guard = navigation/demo only. Production authorization is server-side.
  if (!session) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (role === "admin" && session.role !== "admin") {
    return (
      <div className="flex min-h-svh items-center justify-center bg-ivory p-6 text-center" data-testid="permission-denied">
        <div>
          <p className="font-heading text-3xl">Akses ditolak</p>
          <p className="mt-2 text-sm text-muted-foreground">Halaman ini hanya untuk superadmin.</p>
          <Link to="/app" className="mt-4 inline-block text-sm text-olive underline">Kembali ke dashboard</Link>
        </div>
      </div>
    );
  }

  const footer = (
    <div className="space-y-1 border-t border-border pt-4">
      <button type="button" onClick={toggle} data-testid="theme-toggle" className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-sm text-foreground/75 hover:bg-muted">
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        {theme === "dark" ? "Mode terang" : "Mode gelap"}
      </button>
      <Link to="/logout" data-testid="sidebar-logout" className="flex items-center gap-3 rounded-sm px-3 py-2 text-sm text-foreground/75 hover:bg-muted">
        <LogOut className="h-4 w-4" /> Keluar
      </Link>
      <div className="px-3 pt-2">
        <p className="truncate text-sm font-medium" data-testid="sidebar-user-name">{session.name}</p>
        <p className="truncate text-xs text-muted-foreground">{session.email}</p>
      </div>
    </div>
  );

  return (
    <div className={cn(theme === "dark" && "dark")}>
      <div className="min-h-svh bg-background text-foreground">
        <DemoBanner />
        <aside className="fixed top-[29px] bottom-0 left-0 z-40 hidden w-64 flex-col justify-between overflow-y-auto border-r border-sidebar-border bg-sidebar px-4 py-6 lg:flex">
          <div>
            <div className="mb-8 flex items-center justify-between px-3">
              <Logo to={role === "admin" ? "/admin" : "/app"} />
              <span className="rounded-sm border border-border px-1.5 py-0.5 text-[0.6rem] font-semibold tracking-wider text-muted-foreground uppercase">{badge}</span>
            </div>
            <SideNav groups={groups} />
          </div>
          <div className="mt-6">{footer}</div>
        </aside>

        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur lg:hidden">
          <Logo to={role === "admin" ? "/admin" : "/app"} />
          <button type="button" onClick={() => setOpen(true)} className="flex h-11 w-11 items-center justify-center" aria-label="Buka menu" data-testid="app-mobile-menu-toggle">
            <Menu className="h-5 w-5" />
          </button>
        </header>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="left" className={cn("w-72 overflow-y-auto p-5", theme === "dark" && "dark")}>
            <SheetTitle className="mb-6"><Logo to={role === "admin" ? "/admin" : "/app"} /></SheetTitle>
            <SideNav groups={groups} onNavigate={() => setOpen(false)} />
            <div className="mt-6">{footer}</div>
          </SheetContent>
        </Sheet>

        <main className={cn("lg:pl-64", mobileNav && "pb-20 lg:pb-0")}>
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
            {children ?? <Outlet />}
          </div>
        </main>

        {mobileNav && (
          <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-background lg:hidden" aria-label="Navigasi bawah">
            {mobileNav.map((it) => (
              <NavLink key={it.href} to={it.href} end={it.end} data-testid={`bottom-${it.testId}`}
                className={({ isActive }) => cn("flex flex-col items-center gap-1 py-2.5 text-[0.65rem]", isActive ? "text-olive" : "text-muted-foreground")}>
                <it.icon className="h-5 w-5" />
                {it.label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
