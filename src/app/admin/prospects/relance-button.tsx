"use client";

import { useState, useTransition } from "react";
import { relanceLeadAction } from "@/app/admin/actions";

export function RelanceButton({
  leadId,
  alreadySent,
}: {
  leadId: string;
  alreadySent: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);

  return (
    <button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await relanceLeadAction(leadId);
          setDone(true);
        })
      }
      className="text-xs font-medium text-primary hover:text-accent disabled:opacity-50 whitespace-nowrap"
    >
      {pending
        ? "Envoi…"
        : done
          ? "Relance envoyée ✓"
          : alreadySent
            ? "Relancer à nouveau"
            : "Relancer par email"}
    </button>
  );
}
