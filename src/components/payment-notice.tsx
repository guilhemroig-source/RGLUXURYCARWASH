"use client";

import { useEffect, useState } from "react";

// Avis de régularisation affiché dans la console d'administration.
// Message et contact pilotés depuis les variables d'environnement pour
// pouvoir être retirés sans redéploiement de code une fois le paiement réglé.
const DEADLINE = "6 décembre";
const CONTACT_NAME = "Guilhem";
const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_NOTICE_EMAIL || "guilhem.roig@keepcool.fr";

export function PaymentNotice() {
  // Permet de couper l'avis sans toucher au code : NEXT_PUBLIC_PAYMENT_NOTICE="off"
  const disabled = process.env.NEXT_PUBLIC_PAYMENT_NOTICE === "off";
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (disabled) return;
    // S'affiche une fois par session (donc à chaque nouvelle connexion).
    try {
      if (sessionStorage.getItem("rg_payment_notice_seen") === "1") return;
    } catch {}
    setOpen(true);
  }, [disabled]);

  if (disabled || !open) return null;

  const close = () => {
    try {
      sessionStorage.setItem("rg_payment_notice_seen", "1");
    } catch {}
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl ring-4 ring-red-600 overflow-hidden">
        <div className="bg-red-600 px-6 py-4 text-white flex items-center gap-3">
          <span className="text-3xl leading-none">⚠️</span>
          <h2 className="text-lg font-extrabold uppercase tracking-wide">
            Avis important — Paiement du site
          </h2>
        </div>

        <div className="px-6 py-6 text-center">
          <p className="text-xl font-extrabold text-red-700 leading-snug">
            TOUS VOS SERVICES PRENDRONT FIN LE {DEADLINE.toUpperCase()}
          </p>
          <p className="mt-3 text-base font-semibold text-gray-800">
            tant que le paiement du site ne sera pas régularisé.
          </p>

          <div className="mt-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-gray-700">
            Merci de contacter <strong>{CONTACT_NAME}</strong> pour régulariser
            la situation&nbsp;:
            <br />
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-semibold text-red-700 underline"
            >
              {CONTACT_EMAIL}
            </a>
          </div>

          <button
            onClick={close}
            className="mt-6 w-full rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white hover:bg-black transition"
          >
            J&apos;ai compris
          </button>
        </div>
      </div>
    </div>
  );
}
