import type { Metadata, Viewport } from "next";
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
    <html lang="en">
      <body className="flex min-h-dvh flex-col antialiased">{children}</body>
    </html>
  );
}
