"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import {
  CalendarClock,
  ClipboardList,
  LogOut,
  Settings,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";
import type { StaffRole } from "@/types/next-auth";

interface AdminNavProps {
  userName: string;
  role: StaffRole;
}

export function AdminNav({ userName, role }: AdminNavProps) {
  const pathname = usePathname() || "/admin/dashboard";
  const [menuOpen, setMenuOpen] = useState(false);
  const isAdmin = role === "admin";

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const links = [
    {
      href: "/admin/dashboard",
      label: "Appointments",
      icon: ClipboardList,
      show: true,
    },
    {
      href: "/admin/schedule",
      label: "Schedule & Leaves",
      icon: CalendarClock,
      show: isAdmin,
    },
    {
      href: "/admin/settings",
      label: "Settings",
      icon: Settings,
      show: isAdmin,
    },
  ].filter((l) => l.show);

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/admin/dashboard"
            className="font-display truncate text-lg leading-none text-primary sm:text-xl"
          >
            Clinic Staff
          </Link>
          <span className="shrink-0 rounded-full border border-border-subtle bg-surface-soft px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink">
            {role}
          </span>
        </div>

        {/* Desktop & tablet horizontal nav */}
        <nav
          aria-label="Admin navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {links.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium ${
                  active
                    ? "bg-surface-soft text-primary"
                    : "text-ink-muted hover:bg-surface-soft/70 hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-full px-3 py-2 text-sm text-ink-muted hover:bg-surface-soft/70 hover:text-ink"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Site
          </Link>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <span className="hidden max-w-[140px] truncate text-xs text-ink-muted lg:inline">
            {userName}
          </span>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/admin/login" })}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-border-subtle px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-soft"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>

        {/* Mobile hamburger button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close staff menu" : "Open staff menu"}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-border-subtle px-3.5 text-sm font-semibold text-ink md:hidden"
        >
          {menuOpen ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              Close
            </>
          ) : (
            <>
              <Menu className="h-4 w-4" aria-hidden="true" />
              Menu
            </>
          )}
        </button>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile admin navigation"
          className="max-h-[calc(100dvh-68px)] overflow-y-auto border-t border-border-subtle bg-surface px-4 pb-5 pt-2 shadow-lg md:hidden"
        >
          <p className="border-b border-border-subtle/70 pb-2 text-xs text-ink-muted">
            Signed in as <strong className="text-ink">{userName}</strong> ({role})
          </p>
          <div className="mt-2 flex flex-col gap-1">
            {links.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-h-[48px] items-center gap-2.5 rounded-xl px-3 text-sm font-medium ${
                    active
                      ? "bg-surface-soft text-primary"
                      : "text-ink hover:bg-surface-soft/70"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/"
              className="flex min-h-[48px] items-center gap-2.5 rounded-xl px-3 text-sm text-ink-muted hover:bg-surface-soft/70"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              View public site
            </Link>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/admin/login" })}
              className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-border-subtle px-4 text-sm font-semibold text-ink hover:bg-surface-soft"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
