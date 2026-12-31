import type { Metadata } from "next";
import Link from "next/link";
import { getActiveServices } from "@/lib/queries";
import { formatFee } from "@/lib/content";
import { VisitJourney } from "@/components/public/VisitJourney";

export const metadata: Metadata = {
  title: "Services & Fees",
  description: "List of outpatient services, facilities, and applicable fees.",
};

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const services = await getActiveServices();

  return (
    <div>
      <section className="mx-auto max-w-[1360px] px-4 pb-12 pt-12 sm:px-6 lg:px-10 lg:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="font-display text-balance text-4xl leading-[1.04] tracking-[-0.015em] text-ink sm:text-6xl">
              Services &amp; fees
            </h1>
            <p className="text-pretty mt-4 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
              Standard outpatient services and consultation fees payable at the
              clinic reception desk. Online payment is not enabled in this
              version.
            </p>
          </div>
          <Link
            href="/appointment"
            className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-primary px-7 py-3 text-[15px] font-semibold text-primary-ink transition-all hover:bg-primary-hover active:scale-[0.98]"
          >
            Book a visit
          </Link>
        </div>

        <div className="mt-10 overflow-hidden rounded-[22px] border border-border-subtle bg-surface">
          {services.length === 0 ? (
            <p className="p-8 text-sm text-ink-muted">
              No services have been listed yet. Add clinic services in Admin →
              Settings.
            </p>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {services.map((service) => (
                <li
                  key={service.id}
                  className="flex flex-col gap-2 px-6 py-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8 sm:px-8"
                >
                  <div>
                    <h2 className="font-display text-2xl text-ink">
                      {service.name}
                    </h2>
                    {service.description && (
                      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-[15.5px]">
                        {service.description}
                      </p>
                    )}
                  </div>
                  <span className="tabular-nums shrink-0 self-start whitespace-nowrap rounded-full bg-surface-soft px-4 py-1.5 text-sm font-semibold text-ink sm:self-baseline">
                    {formatFee(service.fee)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <VisitJourney
        heading="How advised tests & follow-up work"
        subtitle="If your doctor advises laboratory investigations during an outpatient visit, this is what typically follows."
        steps={[
          {
            title: "The doctor writes it",
            description:
              "Only tests relevant to assessing your health or guiding next steps are advised.",
          },
          {
            title: "Preparation check",
            description:
              "The reception desk informs you whether fasting or specific timing is needed before sample collection.",
          },
          {
            title: "Report arrives",
            description:
              "Collect your report from the advised laboratory and bring a copy to your follow-up consultation.",
          },
          {
            title: "Doctor explains it",
            description:
              "Your doctor reviews the report with you and explains next steps clearly in person.",
          },
        ]}
        ctaHref="/appointment"
        ctaLabel="Book a visit"
      />
    </div>
  );
}
