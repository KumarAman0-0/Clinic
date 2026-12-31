import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ShieldCheck } from "lucide-react";
import { HEALTH_ARTICLES } from "@/lib/content";

export const metadata: Metadata = {
  title: "Health Information",
  description:
    "General patient-education articles authored and attributed with doctor qualification and registration number.",
};

/**
 * Compliance note:
 * Health education pages MUST show the doctor's name, qualification, and
 * medical council registration number, and MUST NOT include booking buttons.
 */
export default function HealthIndexPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="flex items-center gap-2 text-sm font-semibold text-primary">
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        <span>Patient Education</span>
      </div>
      <h1 className="font-display mt-3 text-4xl leading-[1.06] tracking-[-0.015em] text-ink sm:text-5xl">
        Health information
      </h1>
      <p className="text-pretty mt-3 max-w-2xl text-base leading-relaxed text-ink-muted">
        General educational articles for patient awareness. These notes do not
        replace a clinical examination, diagnosis, or personalised advice from a
        registered medical practitioner.
      </p>

      <div className="mt-10 space-y-5">
        {HEALTH_ARTICLES.map((article) => (
          <article
            key={article.slug}
            className="rounded-[20px] border border-border-subtle bg-surface p-6 sm:p-8"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {article.category}
            </p>
            <h2 className="font-display mt-2 text-2xl leading-snug text-ink sm:text-3xl">
              <Link
                href={`/health/${article.slug}`}
                className="hover:text-primary hover:underline underline-offset-4"
              >
                {article.title}
              </Link>
            </h2>
            <p className="mt-2.5 text-[15.5px] leading-relaxed text-ink-muted">
              {article.summary}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl bg-surface-sand/60 px-4 py-3 text-xs text-ink">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>
                Reviewed by <strong>{article.authorName}</strong> (
                {article.authorQualification}) · {article.authorCouncil} Reg.
                No.: <strong>{article.authorRegNumber}</strong>
              </span>
            </div>

            <div className="mt-4">
              <Link
                href={`/health/${article.slug}`}
                className="text-sm font-semibold text-primary underline underline-offset-4 hover:text-primary-hover"
              >
                Read article
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
