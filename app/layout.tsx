import type { Metadata, Viewport } from "next";
import { RefreshSplashLoader } from "@/components/ui/RefreshSplashLoader";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f2e7",
};

export const metadata: Metadata = {
  title: {
    default: "Gomti Family Clinic (Demo) — Outpatient Clinic & Appointment Booking",
    template: "%s | Gomti Family Clinic (Demo)",
  },
  description:
    "View doctor profiles, consultation timings, services, fees, and book an outpatient appointment token online (demo preview data).",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link
          rel="preload"
          href="/fonts/figtree-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/young-serif-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        <RefreshSplashLoader />
        {children}
      </body>
    </html>
  );
}
