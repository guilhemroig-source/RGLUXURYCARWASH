"use client";

import { useActionState } from "react";
import { changePassword, type PasswordState } from "../actions";

const initial: PasswordState = {};

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, initial);

  return (
    <form action={formAction} className="bg-card rounded-2xl shadow-sm p-6 max-w-md space-y-4">
      <Field name="current" label="Mot de passe actuel" />
      <Field name="next" label="Nouveau mot de passe (min. 8 caractères)" />
      <Field name="confirm" label="Confirmer le nouveau mot de passe" />

      {state.error && (
        <p className="text-sm text-danger bg-danger/10 rounded-lg px-3 py-2">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="text-sm text-success bg-success/10 rounded-lg px-3 py-2">
          Mot de passe mis à jour ✓
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-primary text-primary-fg font-semibold px-7 py-2.5 text-sm hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Enregistrement…" : "Changer le mot de passe"}
      </button>
    </form>
  );
}

function Field({ name, label }: { name: string; label: string }) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium mb-1">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type="password"
        required
        autoComplete={name === "current" ? "current-password" : "new-password"}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
      />
    </div>
  );
}
