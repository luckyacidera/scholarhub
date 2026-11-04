import { GraduationCap, ClipboardCheck } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "../lib/utils";

const sections = [
  { to: "/scholarships", label: "Scholarships", icon: GraduationCap },
  { to: "/eligibility", label: "Eligibility checker", icon: ClipboardCheck },
];

export function BrowseSectionTabs() {
  return (
    <nav aria-label="Browse sections" className="mb-6 grid grid-cols-2 gap-1 border-b border-border sm:flex sm:gap-5">
      {sections.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => cn(
            "inline-flex min-h-10 min-w-0 items-center justify-center gap-1.5 border-b-2 border-transparent text-xs font-medium text-muted transition-colors duration-150 hover:text-foreground sm:justify-start sm:gap-2 sm:text-sm",
            isActive && "border-accent text-foreground",
          )}
        >
          <Icon aria-hidden="true" size={16} strokeWidth={1.5} />{label}
        </NavLink>
      ))}
    </nav>
  );
}
