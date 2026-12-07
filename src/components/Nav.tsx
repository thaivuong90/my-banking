"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutUser, useApp } from "./AppProvider";
import { MaturityBell } from "./MaturityBell";

const links = [
  { href: "/", label: "Savings accounts" },
  { href: "/banks/", label: "Banks" },
];

export function Nav() {
  const pathname = usePathname();
  const { user } = useApp();
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
        <span className="font-semibold">My Banking</span>
        <nav className="flex gap-1">
          {links.map((l) => {
            const active =
              l.href === "/" ? pathname === "/" : pathname.startsWith(l.href.slice(0, -1));
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-md px-3 py-1.5 text-sm ${
                  active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm text-slate-500">
          <span className="hidden sm:inline">{user.email}</span>
          <MaturityBell />
          <button className="btn-secondary" onClick={signOutUser}>
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
