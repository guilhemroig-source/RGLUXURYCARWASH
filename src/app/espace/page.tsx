import { redirect } from "next/navigation";
import { getMemberCustomerId } from "@/lib/member";
import { RequestLinkForm } from "./request-form";

export default async function EspacePage(props: {
  searchParams: Promise<{ error?: string }>;
}) {
  const cid = await getMemberCustomerId();
  if (cid) redirect("/espace/mes-rendez-vous");

  const { error } = await props.searchParams;

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-2xl font-bold">Espace membre</h1>
      <p className="text-muted text-sm mt-1 mb-6">
        Retrouvez l&apos;historique de vos rendez-vous et vos factures. Saisissez
        l&apos;email utilisé lors de votre réservation : nous vous envoyons un
        lien de connexion sécurisé.
      </p>

      {error === "lien" && (
        <p className="text-sm text-danger bg-danger/10 rounded-lg px-3 py-2 mb-4">
          Ce lien est invalide ou expiré. Demandez-en un nouveau.
        </p>
      )}

      <div className="bg-card rounded-2xl shadow-sm p-6">
        <RequestLinkForm />
      </div>
    </div>
  );
}
