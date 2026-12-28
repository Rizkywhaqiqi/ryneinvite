import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useSession } from "@/hooks/useSession";
import { buttonVariants } from "@/components/ui/buttonVariants";
import { BRAND } from "@/config/site";

const menu = [
  ["templates", "Template"],
  ["features", "Fitur"],
  ["pricing", "Harga"],
  ["how-it-works", "Cara kerja"],
  ["faq", "FAQ"],
];
export default function PublicLayout() {
  const session = useSession();
  const { key } = useLocation();
  const [menuKey, setMenuKey] = useState<string | null>(null);
  const open = menuKey === key;
  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <header className="border-b border-charcoal/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link to="/" className="font-heading text-2xl">
            RyneInvite
          </Link>
          <nav
            id="main-nav"
            aria-label="Utama"
            className={
              (open ? "flex" : "hidden") +
              " order-last w-full flex-col gap-5 text-sm lg:order-none lg:flex lg:w-auto lg:flex-row"
            }
          >
            {menu.map(([path, label]) => (
              <NavLink
                key={path}
                to={"/" + path}
                onClick={() => setMenuKey(null)}
                className={({ isActive }) =>
                  isActive
                    ? "text-olive underline underline-offset-4"
                    : "hover:underline"
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link
              className={buttonVariants({ size: "sm" })}
              to={
                session
                  ? session.role === "admin"
                    ? "/admin"
                    : "/app"
                  : "/login"
              }
            >
              {session ? "Dashboard" : "Masuk"}
            </Link>
            <button
              className="text-sm lg:hidden"
              aria-expanded={open}
              aria-controls="main-nav"
              onClick={() => setMenuKey(open ? null : key)}
            >
              {open ? "Tutup" : "Menu"}
            </button>
          </div>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="border-t border-charcoal/10 px-5 py-10 text-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-6">
          <span>
            © {new Date().getFullYear()} {BRAND.company}
          </span>
          <nav aria-label="Informasi" className="flex flex-wrap gap-4">
            {[
              ["about", "Tentang"],
              ["refer-and-earn", "Referral"],
              ["help", "Bantuan"],
              ["contact", "Kontak"],
              ["terms", "Syarat"],
              ["privacy", "Privasi"],
              ["refund-policy", "Pengembalian dana"],
            ].map(([path, label]) => (
              <Link key={path} to={"/" + path}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
