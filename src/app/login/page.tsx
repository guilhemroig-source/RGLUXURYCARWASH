import Link from "next/link";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/logo";

export const metadata = {
  title: "Connexion admin — RG Luxury Car Wash",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-primary px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <Logo href="/" size={84} badge />
          <h1 className="text-2xl font-bold text-primary-fg mt-5">
            Espace administrateur
          </h1>
          <p className="text-white/60 text-sm mt-1">
            Connectez-vous pour gérer vos rendez-vous.
          </p>
        </div>

        <div className="bg-card rounded-2xl shadow-xl p-6">
          <LoginForm />
        </div>

        <p className="text-center text-white/40 text-xs mt-6">
          <Link href="/" className="hover:text-white/70">
            ← Retour au site
          </Link>
        </p>
      </div>
    </main>
  );
}
