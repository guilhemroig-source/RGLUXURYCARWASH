"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="rounded-full bg-primary text-primary-fg font-semibold px-6 py-2 text-sm hover:opacity-90"
    >
      Imprimer / PDF
    </button>
  );
}
