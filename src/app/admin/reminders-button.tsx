"use client";

import { useState, useTransition } from "react";
import { runRemindersAction } from "./actions";

export function RemindersButton() {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={() =>
          startTransition(async () => {
            setMsg(null);
            const r = await runRemindersAction();
            setMsg(
              r.sent === 0
                ? "Aucun rappel à envoyer pour le moment."
                : `${r.sent} rappel${r.sent > 1 ? "s" : ""} envoyé${r.sent > 1 ? "s" : ""}.`,
            );
          })
        }
        disabled={pending}
        className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:border-accent disabled:opacity-60"
      >
        {pending ? "Envoi…" : "Envoyer les rappels dus"}
      </button>
      {msg && <span className="text-sm text-muted">{msg}</span>}
    </div>
  );
}
