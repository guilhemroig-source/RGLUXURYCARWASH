"use client";

import { useActionState } from "react";
import { requestMemberLink, type LinkState } from "./actions";

const initial: LinkState = {};

export function RequestLinkForm() {
  const [state, formAction, pending] = useActionState(
    requestMemberLink,
    initial,
  );

  if (state.sent) {
    return (
      <div className="text-center py-4">
        <div className="mx-auto w-12 h-12 rounded-full bg-success/15 text-success flex items-center justify-center text-2xl">
          ✓
        </div>
        <p className="mt-3 text-sm">
          Si un compte existe pour cet email, un lien de connexion vient
          d&apos;être envoyé. Vérifiez votre boîte mail.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium mb-1">
          Votre email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="votre@email.fr"
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </div>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-accent text-accent-fg font-semibold py-2.5 text-sm hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Envoi…" : "Recevoir mon lien de connexion"}
      </button>
    </form>
  );
}
