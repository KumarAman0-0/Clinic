"use client";

import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/content";

interface WhatsAppButtonProps {
  whatsapp: string;
  phone: string;
}

export function WhatsAppButton({ whatsapp, phone }: WhatsAppButtonProps) {
  const pathname = usePathname() || "/";
  // Compliance rule: keep health information pages free of booking / promotional action buttons.
  if (pathname === "/health" || pathname.startsWith("/health/")) {
    return null;
  }

  const envFallback = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const href =
    buildWhatsAppUrl(whatsapp) ||
    buildWhatsAppUrl(phone) ||
    buildWhatsAppUrl(envFallback);

  if (!href) {
    return null;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with clinic on WhatsApp"
      className="print-hide fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-30 inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-2 rounded-full bg-forest-dark px-4 py-3 text-sm font-semibold text-canvas shadow-lg ring-1 ring-canvas/20 transition-transform hover:scale-[1.02] hover:bg-primary sm:px-5"
    >
      <MessageCircle className="h-4 w-4 text-gold" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
