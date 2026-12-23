"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutUser, useApp } from "./AppProvider";
import { MaturityBell } from "./MaturityBell";
import { LanguageSwitch } from "./LanguageSwitch";
import { useT } from "@/lib/i18n";

const links = [
  { href: "/", label: "navAccounts" },
  { href: "/banks/", label: "navBanks" },
  { href: "/expenses/", label: "navExpenses" },
  { href: "/lottery/", label: "navLottery" },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href.slice(0, -1));
}

export function Nav() {
  const pathname = usePathname();
  const { user } = useApp();
  const { t } = useT();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      {/* Row 1: brand, (tabs on wide screens), bell, sign out */}
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, tiny icon */}
          <img src="/icons/icon-192.png" alt="" width={28} height={28} className="rounded-md" />
          <span className="font-semibold text-slate-900">My Banking</span>
        </Link>

        <nav className="ml-4 hidden gap-1 sm:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(pathname, l.href) ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm ${
                isActive(pathname, l.href)
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t(l.label)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <LanguageSwitch className="mr-1" />
          <span className="hidden max-w-48 truncate text-sm text-slate-500 md:inline" title={user.email ?? ""}>
            {user.email}
          </span>
          <MaturityBell />
          <button
            className="flex items-center gap-1.5 rounded-md p-2 text-sm text-slate-600 hover:bg-slate-100 sm:border sm:border-slate-300 sm:px-3 sm:py-1.5"
            onClick={signOutUser}
            title={t("signOut")}
            aria-label={t("signOut")}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 sm:hidden" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
            <span className="hidden sm:inline">{t("signOut")}</span>
          </button>
        </div>
      </div>

      {/* Row 2 (phones only): tabs across the full width */}
      <nav className="grid grid-cols-4 border-t border-slate-100 sm:hidden" aria-label="Main">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={isActive(pathname, l.href) ? "page" : undefined}
            className={`border-b-2 px-1 py-2.5 text-center text-[13px] font-medium leading-tight ${
              isActive(pathname, l.href)
                ? "border-slate-900 text-slate-900"
                : "border-transparent text-slate-500"
            }`}
          >
            {t(l.label)}
          </Link>
        ))}
      </nav>
    </header>
  );
}
