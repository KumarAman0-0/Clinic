import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { HEALTH_ARTICLES } from "@/lib/content";

export async function generateStaticParams() {
  return HEALTH_ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = HEALTH_ARTICLES.find((a) => a.slug === slug);
  if (!article) return { title: "Article Not Found" };
  return {
    title: article.title,
    description: article.summary,
  };
}

/**
 * Compliance note:
 * Individual health article pages show the reviewing doctor's name,
 * qualification, and registration number, and contain NO booking button.
 */
export default async function HealthArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = HEALTH_ARTICLES.find((a) => a.slug === slug);
  if (!article) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <Link
        href="/health"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-4"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Health Information
      </Link>

      <header className="mt-6 border-b border-border-subtle pb-7">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          {article.category}
        </p>
        <h1 className="font-display mt-2 text-3xl leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
          {article.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted sm:text-lg">
          {article.summary}
        </p>

        <div className="mt-6 rounded-[16px] bg-surface-sand p-4 text-xs leading-relaxed text-ink sm:p-5">
          <div className="flex items-start gap-2.5">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              <p>
                <strong>Author / Reviewer:</strong> {article.authorName},{" "}
                {article.authorQualification}
              </p>
              <p className="mt-0.5">
                <strong>Registration:</strong> {article.authorCouncil} · Reg.
                No.: {article.authorRegNumber}
              </p>
              <p className="mt-0.5 text-ink-muted">
                Status / Date: {article.publishedLabel}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="mt-9 space-y-9">
        {article.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="font-display text-2xl text-ink sm:text-3xl">
              {section.heading}
            </h2>
            <div className="mt-3 space-y-3 text-base leading-relaxed text-ink-muted">
              {section.paragraphs.map((text, idx) => (
                <p key={idx}>{text}</p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <aside className="mt-12 rounded-[16px] border border-border-subtle bg-surface p-5 text-xs leading-relaxed text-ink-muted">
        <strong className="text-ink">Disclaimer:</strong> This article is for
        general health education only and is not a substitute for an in-person
        consultation, diagnosis, or treatment plan from a registered medical
        practitioner. Draft placeholders must be reviewed and signed off by the
        clinic&apos;s doctor prior to publication.
      </aside>
    </article>
  );
}
