import Link from "next/link";

interface JourneyStep {
  title: string;
  description: string;
}

const DEFAULT_STEPS: JourneyStep[] = [
  {
    title: "Choose a time online",
    description:
      "Pick a doctor, date, and open slot in IST from your phone without waiting on a call.",
  },
  {
    title: "Receive your token",
    description:
      "Enter only your name, mobile number, and consent to get a token number and private cancel link.",
  },
  {
    title: "Check in at the desk",
    description:
      "Show your token at reception when you arrive. Bring past prescriptions or reports if you have them.",
  },
  {
    title: "Meet the doctor",
    description:
      "Discuss symptoms directly during consultation—never enter medical history in the online form.",
  },
];

interface VisitJourneyProps {
  heading?: string;
  subtitle?: string;
  steps?: JourneyStep[];
  ctaHref?: string;
  ctaLabel?: string;
}

export function VisitJourney({
  heading = "From booking to consultation",
  subtitle,
  steps = DEFAULT_STEPS,
  ctaHref = "/appointment",
  ctaLabel = "Book a visit",
}: VisitJourneyProps) {
  return (
    <section
      aria-labelledby="journey-heading"
      className="bg-surface-sand py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <h2
          id="journey-heading"
          className="font-display text-balance text-3xl leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl"
        >
          {heading}
        </h2>
        {subtitle && (
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
            {subtitle}
          </p>
        )}

        {/* Desktop horizontal line-art illustration strip (original minimal vector) */}
        <div className="mt-10 hidden md:block">
          <svg
            viewBox="0 0 1200 210"
            className="h-auto w-full text-primary"
            fill="none"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {/* Baseline */}
            <path d="M0 190H1200" strokeOpacity="0.28" />

            {/* Step 1: Calendar / slot selection */}
            <rect x="64" y="42" width="144" height="148" rx="14" />
            <path d="M64 82H208M100 26V54M172 26V54" />
            <rect x="92" y="106" width="32" height="24" rx="5" fill="#d9643a" stroke="none" />
            <path d="M140 118H180M92 154H136M152 154H180" />

            {/* Step 2: Token ticket */}
            <path d="M368 62H536V104C520 104 520 132 536 132V172H368V132C384 132 384 104 368 104V62Z" />
            <path d="M418 62V172" strokeDasharray="8 10" strokeOpacity="0.55" />
            <circle cx="477" cy="117" r="22" fill="#e9b949" stroke="none" />
            <path d="M467 117L474 124L488 109" stroke="#33260a" strokeWidth="4.5" />

            {/* Step 3: Clinic desk / clock */}
            <circle cx="752" cy="100" r="62" />
            <path d="M752 64V100L776 116" />
            <path d="M666 190H838" />
            <path d="M708 190V172M796 190V172" />

            {/* Step 4: Conversation / prescription guidance */}
            <rect x="962" y="48" width="176" height="106" rx="14" />
            <path d="M1008 154L994 186L1044 154" />
            <path d="M998 86H1102M998 118H1068" />
            <circle cx="1114" cy="60" r="14" fill="#1f5a41" stroke="none" />
          </svg>
        </div>

        {/* Steps grid (4 columns desktop, left-bordered vertical timeline mobile) */}
        <ol className="mt-8 grid grid-cols-1 gap-0 md:mt-5 md:grid-cols-4 md:gap-8">
          {steps.map((step, idx) => (
            <li
              key={step.title}
              className="border-l-[3px] border-primary py-4 pl-6 md:border-l-0 md:py-0 md:pl-0"
            >
              <span className="tabular-nums text-xs font-semibold uppercase tracking-wider text-primary md:hidden">
                Step {idx + 1}
              </span>
              <h3 className="font-display mt-1 text-2xl leading-tight text-ink md:mt-0">
                {step.title}
              </h3>
              <p className="text-pretty mt-2 text-[15.5px] leading-relaxed text-ink-muted">
                {step.description}
              </p>
            </li>
          ))}
        </ol>

        {ctaHref && ctaLabel && (
          <div className="mt-9">
            <Link
              href={ctaHref}
              className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-primary px-7 py-3 text-[15px] font-semibold text-primary-ink transition-all hover:bg-primary-hover active:scale-[0.98]"
            >
              {ctaLabel}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
