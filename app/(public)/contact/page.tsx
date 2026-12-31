import type { Metadata } from "next";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { getClinicSettings } from "@/lib/queries";
import {
  buildTelUrl,
  buildWhatsAppUrl,
  getSafeMapEmbedUrl,
} from "@/lib/content";

export const metadata: Metadata = {
  title: "Contact & Map",
  description: "Clinic address, map location, phone number, WhatsApp, and timings.",
};

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const settings = await getClinicSettings();
  const telUrl = buildTelUrl(settings.phone);
  const waUrl =
    buildWhatsAppUrl(settings.whatsapp) || buildWhatsAppUrl(settings.phone);
  const safeMapUrl = getSafeMapEmbedUrl(settings.mapUrl);

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
      <h1 className="font-display text-4xl leading-[1.04] tracking-[-0.015em] text-ink sm:text-6xl">
        Contact &amp; location
      </h1>
      <p className="mt-3 max-w-2xl text-base text-ink-muted">
        Reach the clinic reception desk for timings, directions, or appointment
        assistance.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-[22px] bg-emerald p-7 text-canvas sm:p-9 lg:col-span-5">
          <div>
            <h2 className="font-display text-3xl text-canvas">
              {settings.name}
            </h2>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-canvas/15 px-3.5 py-1.5 text-xs font-medium text-canvas">
              <ShieldCheck
                className="h-3.5 w-3.5 text-gold"
                aria-hidden="true"
              />
              CMO Reg. No.: {settings.cmoRegNumber}
            </div>
          </div>

          <div className="flex items-start gap-3 pt-2 text-sm">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-gold"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-canvas">Address</p>
              <p className="mt-0.5 leading-relaxed text-canvas/85">
                {settings.address}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 text-sm">
            <Phone
              className="mt-0.5 h-4 w-4 shrink-0 text-gold"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-canvas">Phone</p>
              {telUrl ? (
                <a
                  href={telUrl}
                  className="mt-0.5 block font-semibold text-canvas underline underline-offset-4"
                >
                  {settings.phone}
                </a>
              ) : (
                <p className="mt-0.5 text-canvas/85">{settings.phone}</p>
              )}
            </div>
          </div>

          {settings.email && (
            <div className="flex items-start gap-3 text-sm">
              <Mail
                className="mt-0.5 h-4 w-4 shrink-0 text-gold"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-canvas">Email</p>
                <p className="mt-0.5 text-canvas/85">{settings.email}</p>
              </div>
            </div>
          )}

          {settings.timingsSummary && (
            <div className="flex items-start gap-3 text-sm">
              <Clock
                className="mt-0.5 h-4 w-4 shrink-0 text-gold"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-canvas">Timings</p>
                <p className="mt-0.5 text-canvas/85">
                  {settings.timingsSummary}
                </p>
              </div>
            </div>
          )}

          <div className="border-t border-canvas/20 pt-5">
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-gold-ink transition-all hover:brightness-105"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Chat on WhatsApp
              </a>
            ) : (
              <p className="text-xs leading-relaxed text-canvas/75">
                WhatsApp click-to-chat button activates automatically once a
                valid 10-digit WhatsApp or phone number is saved in Admin →
                Settings.
              </p>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-[22px] border border-border-subtle bg-surface lg:col-span-7">
          {safeMapUrl ? (
            <iframe
              title={`${settings.name} location map`}
              src={safeMapUrl}
              className="aspect-[4/3] min-h-[240px] max-h-[60dvh] w-full border-0 lg:aspect-auto lg:h-full lg:min-h-[440px] lg:max-h-none"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="flex h-full min-h-[340px] flex-col items-center justify-center bg-surface-sand p-10 text-center">
              <MapPin className="h-9 w-9 text-primary" aria-hidden="true" />
              <p className="font-display mt-3 text-2xl text-ink">
                Map embed placeholder
              </p>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
                Paste a Google Maps embed URL (https://www.google.com/maps/embed?...)
                in Admin → Settings to display the interactive map here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
