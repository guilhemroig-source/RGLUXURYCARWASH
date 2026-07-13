import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata = {
  title: "Espace membre — RG Luxury Car Wash",
  robots: { index: false, follow: false },
};

export default function EspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-muted-bg">
      <header className="bg-primary text-white">
        <div className="mx-auto max-w-3xl px-4 h-16 flex items-center justify-between">
          <Logo href="/" size={38} badge />
          <Link href="/" className="text-sm text-white/80 hover:text-white">
            Retour au site
          </Link>
        </div>
      </header>
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-8">{children}</div>
      </main>
    </div>
  );
}
