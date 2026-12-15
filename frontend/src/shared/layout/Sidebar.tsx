import { Building2, PoundSterling, KanbanSquare, LayoutGrid, Users } from "lucide-react";
import { NavLink } from "react-router";
import illustration from "@/shared/assets/accountable.jpg";
import { ThemeToggle } from "@/shared/theme/ThemeToggle";

const SECTIONS = [
  { to: "/", label: "Dashboard", Icon: LayoutGrid, end: true },
  { to: "/organizations", label: "Organizations", Icon: Building2, end: false },
  { to: "/contacts", label: "Contacts", Icon: Users, end: false },
  { to: "/deals", label: "Deals", Icon: PoundSterling, end: false },
  { to: "/pipeline", label: "Pipeline", Icon: KanbanSquare, end: false },
];

export function Sidebar() {
  return (
    <aside className="side">
      <div className="brand">
        <img src={illustration} alt="" />
        <b>Accountable</b>
      </div>
      <nav className="nav" aria-label="Sections">
        {SECTIONS.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end}>
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="side-bottom">
        <ThemeToggle />
        <div className="foot">Local data, saved on this computer</div>
      </div>
    </aside>
  );
}
