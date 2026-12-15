import type { ReactNode } from "react";
import "./TopBar.css";

type Props = { search: ReactNode; menu: ReactNode };

/** The bar above every page's title: search on the left, your menu on the right (UI-24). */
export function TopBar({ search, menu }: Props) {
  return (
    <header className="top-bar">
      {search}
      {menu}
    </header>
  );
}
