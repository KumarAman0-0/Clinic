import Image from "next/image";
import Link from "next/link";
import {
  getActiveDoctors,
  getActiveServices,
  getClinicSettings,
} from "@/lib/queries";
import { buildTelUrl, formatFee } from "@/lib/content";
import { WeeklyTimetable } from "@/components/public/WeeklyTimetable";
import { VisitJourney } from "@/components/public/VisitJourney";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, doctors, services] = await Promise.all([
    getClinicSettings(),
    getActiveDoctors(),
    getActiveServices(),
  ]);

  const telUrl = buildTelUrl(settings.phone);

  return (
    <div>
      {/* Editorial Cutout Hero */}
      <section className="mx-auto max-w-[1440px] px-3 pt-3 sm:px-5 sm:pt-4 lg:px-7">
        <div className="relative">
          <div className="relative h-[clamp(220px,52vw,580px)] overflow-hidden rounded-[22px] bg-surface-sand">
            <Image
              src="/images/hero-clinic.jpg"
              alt="Deep green stethoscope and a fresh sprig of neem leaves on warm cream paper"
              fill
              priority
              sizes="(max-width: 1440px) 100vw, 1440px"
              className="object-cover object-[72%_center] sm:object-center"
            />
          </div>

          <div className="relative z-10 -mt-10 mr-4 rounded-tr-[28px] bg-canvas pb-2 pl-1 pr-5 pt-6 sm:-mt-16 sm:mr-14 sm:rounded-tr-[34px] sm:pl-4 sm:pr-10 lg:absolute lg:bottom-0 lg:left-0 lg:mt-0 lg:mr-0 lg:w-[56%] lg:max-w-[700px] lg:pb-3 lg:pl-10 lg:pr-12 lg:pt-10">
            <h1 className="font-display text-balance text-[clamp(30px,5.2vw,64px)] leading-[1.04] tracking-[-0.015em] text-ink">
              Outpatient care, close to home
            </h1>
            <p className="text-pretty mt-4 max-w-[42ch] text-base leading-relaxed text-ink-muted sm:text-[18.5px]">
              {settings.name}. Check doctor timings, services, and fees, and
              book your token online before you visit.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/appointment"
                className="inline-flex min-h-[50px] w-full items-center justify-center rounded-full bg-primary px-7 py-3 text-[15px] font-semibold text-primary-ink transition-all hover:bg-primary-hover active:scale-[0.98] sm:w-auto"
              >
                Book a visit
              </Link>
              <Link
                href="/doctors"
                className="inline-flex min-h-[50px] w-full items-center justify-center rounded-full px-7 py-3 text-[15px] font-semibold text-ink ring-[1.5px] ring-inset ring-ink transition-colors hover:bg-ink hover:text-canvas sm:w-auto"
              >
                Our doctors
              </Link>
            </div>
            {!settings.isFromDb && (
              <p className="mt-4 inline-block rounded-2xl border border-emergency-border bg-emergency-bg px-3.5 py-2 text-xs text-emergency-ink">
                Demo preview data shown (no database connected yet). Replace all
                names, addresses, phone numbers, fees, and registration numbers
                before launch.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Signature Interactive Weekly Timetable ("Who is in this week") */}
      <WeeklyTimetable doctors={doctors} />

      {/* Emerald Split Services Panel */}
      <section
        aria-labelledby="services-panel-heading"
        className="grid grid-cols-1 bg-emerald text-canvas lg:grid-cols-[46%_1fr]"
      >
        <div className="relative min-h-[300px] sm:min-h-[420px] lg:min-h-[560px]">
          <Image
            src="/images/services-clinic.jpg"
            alt="Cream linen notebook, matte dark green pen, glass of water, and neem leaves on warm stone"
            fill
            sizes="(max-width: 1024px) 100vw, 46vw"
            className="object-cover"
          />
        </div>

        <div className="px-5 py-12 sm:px-10 sm:py-16 lg:px-16 lg:py-20">
          <h2
            id="services-panel-heading"
            className="font-display text-balance text-3xl leading-[1.08] tracking-[-0.015em] text-canvas sm:text-5xl"
          >
            Services and fees
          </h2>
          <p className="mt-3 max-w-lg text-[15.5px] leading-relaxed text-canvas/85">
            Routine outpatient consultations and clinic services listed clearly
            with fees payable at the reception desk.
          </p>

          <ul className="mt-8 divide-y divide-canvas/25 border-t border-b border-canvas/25">
            {services.length > 0 ? (
              services.slice(0, 5).map((service) => (
                <li
                  key={service.id}
                  className="flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <div>
                    <h3 className="font-display text-xl leading-snug text-canvas sm:text-2xl">
                      {service.name}
                    </h3>
                    {service.description && (
                      <p className="mt-1 max-w-[38ch] text-sm text-canvas/80">
                        {service.description}
                      </p>
                    )}
                  </div>
                  <span className="tabular-nums shrink-0 text-sm font-semibold text-gold sm:text-base">
                    {formatFee(service.fee)}
                  </span>
                </li>
              ))
            ) : (
              <li className="py-5 text-sm text-canvas/85">
                Services will appear here once added in Admin → Settings.
              </li>
            )}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/services"
              className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-gold px-7 py-3 text-[15px] font-semibold text-gold-ink transition-all hover:brightness-105 active:scale-[0.98]"
            >
              View services &amp; fees
            </Link>
            {telUrl && (
              <a
                href={telUrl}
                className="inline-flex min-h-[50px] items-center justify-center rounded-full px-7 py-3 text-[15px] font-semibold text-canvas ring-[1.5px] ring-inset ring-canvas/70 hover:bg-canvas/10"
              >
                Call {settings.phone}
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Warm Sand 4-Step Outpatient Journey */}
      <VisitJourney />

      {/* Calm location strip */}
      <section className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-6 rounded-[22px] border border-border-subtle bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-display text-2xl text-ink sm:text-3xl">
              Need directions or clinic timings?
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
              {settings.address} · Phone:{" "}
              <span className="font-semibold text-ink">{settings.phone}</span>
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold text-ink ring-[1.5px] ring-inset ring-ink transition-colors hover:bg-ink hover:text-canvas"
          >
            Contact &amp; map
          </Link>
        </div>
      </section>
    </div>
  );
}
