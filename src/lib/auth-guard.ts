import { redirect } from "next/navigation";
import { auth } from "@/auth";

// À appeler dans les Server Components / Server Actions de l'espace admin.
export async function requireAuth() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session;
}
