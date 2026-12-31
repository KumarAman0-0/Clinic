import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { getClinicSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getClinicSettings();

  return (
    <div className="flex min-h-dvh flex-col">
      <Header clinicName={settings.name} phone={settings.phone} />
      <main className="min-w-0 flex-1">{children}</main>
      <Footer settings={settings} />
      <WhatsAppButton whatsapp={settings.whatsapp} phone={settings.phone} />
    </div>
  );
}
