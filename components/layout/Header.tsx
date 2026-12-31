"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, Phone } from "lucide-react";
import { buildTelUrl } from "@/lib/content";

interface HeaderProps {
  clinicName: string;
  phone: string;
}

const PUBLIC_NAV = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/doctors", label: "Doctors" },
  { href: "/health", label: "Health Info" },
  { href: "/contact", label: "Contact" },
];

export function ClinicLogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      {/* Minimal balanced stethoscope mark */}
      <path
        d="M5 5h3M15 5h3"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M6.5 5v6a5 5 0 0 0 10 0V5"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 16v5a6 6 0 0 0 12 0v-4.2"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="23.5"
        cy="13.5"
        r="3.2"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <circle cx="23.5" cy="13.5" r="1" fill="currentColor" />
    </svg>
  );
}

export function Header({ clinicName, phone }: HeaderProps) {
  const pathname = usePathname() || "/";
  const [menuOpen, setMenuOpen] = useState(false);

  // Compliance rule: health education pages must NOT include a booking button.
  const isHealthRoute =
    pathname === "/health" || pathname.startsWith("/health/");
  const telUrl = buildTelUrl(phone);

  // Close drawer on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Close drawer on Escape key
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle/80 bg-canvas/95 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] backdrop-blur">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2 text-ink hover:text-primary"
          onClick={() => setMenuOpen(false)}
        >
          <ClinicLogoMark className="h-7 w-7 shrink-0 text-primary" />
          <span className="font-display truncate text-lg leading-none tracking-[-0.015em] sm:text-2xl">
            {clinicName}
          </span>
        </Link>

        {/* Full desktop nav starts at lg (1024px) so portrait tablets never crowd or wrap */}
        <nav
          aria-label="Primary navigation"
          className="hidden shrink-0 items-center gap-5 lg:flex xl:gap-7"
        >
          {PUBLIC_NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap border-b-2 py-2 text-[15px] font-medium transition-colors ${
                  active
                    ? "border-ink text-ink"
                    : "border-transparent text-ink-muted hover:border-ink/40 hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {!isHealthRoute && (
            <Link
              href="/appointment"
              className="ml-1 inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-primary px-6 py-2.5 text-[15px] font-semibold text-primary-ink transition-all hover:bg-primary-hover active:scale-[0.98]"
            >
              Book a visit
            </Link>
          )}
        </nav>

        <button
          type="button"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-ink/25 px-4 text-sm font-semibold text-ink lg:hidden"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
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
          aria-label="Mobile and tablet navigation"
          className="max-h-[calc(100dvh-68px)] overflow-y-auto border-t border-border-subtle bg-canvas px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2 shadow-xl sm:px-6 lg:hidden"
        >
          <div className="mx-auto flex max-w-xl flex-col">
            {PUBLIC_NAV.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`flex min-h-[52px] items-center border-b border-ink/15 text-lg ${
                    active ? "font-semibold text-primary" : "text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {telUrl && (
              <a
                href={telUrl}
                className="mt-4 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-ink/30 px-5 text-sm font-semibold text-ink"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                Call {phone}
              </a>
            )}

            {!isHealthRoute && (
              <Link
                href="/appointment"
                onClick={() => setMenuOpen(false)}
                className="mt-3 inline-flex min-h-[50px] items-center justify-center rounded-full bg-primary px-6 text-base font-semibold text-primary-ink hover:bg-primary-hover"
              >
                Book a visit
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
