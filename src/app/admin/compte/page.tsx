import { auth } from "@/auth";
import { ChangePasswordForm } from "./change-password-form";

export const metadata = { title: "Mon compte — Admin" };

export default async function ComptePage() {
  const session = await auth();

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Mon compte</h1>
      <p className="text-muted text-sm mb-6">
        Connecté en tant que{" "}
        <strong>{session?.user?.email ?? "—"}</strong>.
      </p>
      <ChangePasswordForm />
    </div>
  );
}
