import { BookOpen, Menu, Moon, Sun, X } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "../../../components/ui/button";
import { useTheme } from "../../../app/useTheme";

type Props = { compact?: boolean };

export function MarketingHeader({ compact = false }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { dark, toggleTheme } = useTheme();

  return (
    <header className="marketing-header sticky top-0 z-40 border-b border-border bg-surface">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-5 sm:gap-6 sm:px-6">
        <Link to="/" aria-label="ScholarHub home" className="inline-flex shrink-0 items-center gap-2 font-heading text-lg font-semibold tracking-tight text-foreground">
          <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground"><BookOpen className="size-5" strokeWidth={1.75} aria-hidden="true" /></span>
          ScholarHub
        </Link>
        {!compact && (
          <nav aria-label="Public navigation" className="hidden flex-1 items-center justify-center gap-8 md:flex">
            <Link to="/scholarships" className="text-sm font-medium text-foreground hover:text-accent">Browse scholarships</Link>
            <a href={location.pathname === "/" ? "#how-it-works" : "/#how-it-works"} className="text-sm font-medium text-foreground hover:text-accent">How it works</a>
            <a href={location.pathname === "/" ? "#for-schools" : "/#for-schools"} className="text-sm font-medium text-foreground hover:text-accent">For schools</a>
          </nav>
        )}
        <div className="ml-auto hidden items-center gap-3 md:flex">
          <Button asChild variant="ghost" size="sm"><Link to="/login">Sign in</Link></Button>
          <Button asChild size="sm" className="rounded-xl px-4"><Link to="/register">Create account</Link></Button>
        </div>
        {!compact && <button type="button" onClick={toggleTheme} className="ml-auto flex size-10 shrink-0 items-center justify-center rounded-xl border border-border text-foreground hover:bg-surface-muted md:ml-0" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"}>
          {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>}
        <button
          type="button"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border text-foreground md:hidden"
          aria-expanded={menuOpen}
          aria-controls="scholarhub-public-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
        </button>
      </div>
      {menuOpen && (
        <nav id="scholarhub-public-menu" aria-label="Mobile public navigation" className="border-t border-border bg-surface px-5 pb-4 md:hidden">
          <Link onClick={() => setMenuOpen(false)} to="/scholarships" className="block min-h-10 py-3 text-sm text-foreground">Browse scholarships</Link>
          {!compact && <a onClick={() => setMenuOpen(false)} href={location.pathname === "/" ? "#how-it-works" : "/#how-it-works"} className="block min-h-10 py-3 text-sm text-foreground">How it works</a>}
          {!compact && <a onClick={() => setMenuOpen(false)} href={location.pathname === "/" ? "#for-schools" : "/#for-schools"} className="block min-h-10 py-3 text-sm text-foreground">For schools</a>}
          <Link onClick={() => setMenuOpen(false)} to="/login" className="block min-h-10 py-3 text-sm text-foreground">Sign in</Link>
          <Link onClick={() => setMenuOpen(false)} to="/register" className="block min-h-10 py-3 text-sm font-medium text-accent">Create account</Link>
        </nav>
      )}
    </header>
  );
}
