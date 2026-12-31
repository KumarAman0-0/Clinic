import Link from "next/link";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { EMERGENCY_NOTICE } from "@/lib/content";
import type { PublicClinicSettings } from "@/lib/queries";
import { ClinicLogoMark } from "@/components/layout/Header";

interface FooterProps {
  settings: PublicClinicSettings;
}

export function Footer({ settings }: FooterProps) {
  return (
    <footer className="mt-auto">
      {/* Persistent compliant emergency notice strip on every public page */}
      <div className="border-t border-emergency-border bg-emergency-bg">
        <div className="mx-auto flex max-w-[1360px] items-center gap-2.5 px-4 py-3 text-sm font-medium text-emergency-ink sm:px-6 lg:px-10">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{EMERGENCY_NOTICE}</p>
        </div>
      </div>

      {/* Deep botanical forest footer */}
      <div className="bg-forest-dark pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] text-canvas">
        <div className="mx-auto max-w-[1360px] px-4 pb-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.5rem))] pt-12 sm:px-6 sm:pb-[max(3rem,env(safe-area-inset-bottom))] lg:px-10">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5">
                <ClinicLogoMark className="h-7 w-7 shrink-0 text-canvas" />
                <span className="font-display text-2xl leading-none">
                  {settings.name}
                </span>
              </div>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-canvas/85">
                {settings.address}
              </p>
              <p className="mt-2 text-sm text-canvas/90">
                Phone: <span className="font-semibold">{settings.phone}</span>
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-canvas/25 bg-canvas/10 px-4 py-1.5 text-xs font-medium text-canvas">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-gold"
                  aria-hidden="true"
                />
                <span>CMO Reg. No.: {settings.cmoRegNumber}</span>
              </div>
            </div>

            <div className="md:col-span-4">
              <h2 className="font-display text-lg text-canvas">Clinic Pages</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-canvas/80">
                <li>
                  <Link href="/doctors" className="hover:text-canvas hover:underline underline-offset-4">
                    Doctors &amp; Timings
                  </Link>
                </li>
                <li>
                  <Link href="/services" className="hover:text-canvas hover:underline underline-offset-4">
                    Services &amp; Fees
                  </Link>
                </li>
                <li>
                  <Link href="/health" className="hover:text-canvas hover:underline underline-offset-4">
                    Health Information
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-canvas hover:underline underline-offset-4">
                    Contact &amp; Map
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h2 className="font-display text-lg text-canvas">
                Policies &amp; Staff
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm text-canvas/80">
                <li>
                  <Link href="/privacy" className="hover:text-canvas hover:underline underline-offset-4">
                    Privacy Policy (DPDP Act)
                  </Link>
                </li>
                <li>
                  <Link href="/admin/login" className="hover:text-canvas hover:underline underline-offset-4">
                    Staff Login
                  </Link>
                </li>
              </ul>
              <p className="mt-5 text-xs text-canvas/65">
                All clinic timings are shown in IST (Asia/Kolkata).
              </p>
            </div>
          </div>

          <div className="mt-10 border-t border-canvas/15 pt-5 text-xs text-canvas/70 sm:flex sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} {settings.name}. General clinic
              information does not replace an in-person clinical examination.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
