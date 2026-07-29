"use client";

import { useState, useTransition, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CategoryDTO, ServiceWithPrices, OptionDTO } from "@/lib/catalog";
import { formatPrice, formatDuration } from "@/lib/format";
import {
  getSlots,
  createReservation,
  checkVoucher,
  saveLead,
  createQuoteRequest,
} from "./actions";

// Étape sentinelle : formulaire de demande de devis (prestations « sur devis »)
const QUOTE_STEP = 10;
import type { Slot } from "@/lib/availability";
import { OptionsPicker, optionsToInput, optionsTotal } from "./options-picker";

type Props = {
  categories: CategoryDTO[];
  services: ServiceWithPrices[];
  options: OptionDTO[];
};

const STEPS = ["Véhicule", "Prestation", "Options", "Créneau", "Vos infos", "Confirmation"];

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function ReservationWizard({ categories, services, options }: Props) {
  const [step, setStep] = useState(0);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});
  const [dateStr, setDateStr] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoaded, setSlotsLoaded] = useState(false);
  const [startISO, setStartISO] = useState<string | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [makeModel, setMakeModel] = useState("");
  const [plate, setPlate] = useState("");
  const [notes, setNotes] = useState("");

  const [voucherCode, setVoucherCode] = useState("");
  const [voucher, setVoucher] = useState<{ label: string; discount: number } | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [voucherPending, setVoucherPending] = useState(false);

  const [message, setMessage] = useState("");
  const [quoteDone, setQuoteDone] = useState(false);
  // Type de demande au QUOTE_STEP : devis (teintage) ou disponibilité (samedi)
  const [requestKind, setRequestKind] = useState<"DEVIS" | "DISPONIBILITE">("DEVIS");

  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const router = useRouter();
  const [leaveOpen, setLeaveOpen] = useState(false);
  const pendingHref = useRef<string | null>(null);
  // Données à envoyer au commerce si le client abandonne (mises à jour à chaque rendu)
  const leadRef = useRef<Record<string, unknown>>({});
  const activeRef = useRef(false); // true = coordonnées valides saisies, pas finalisé
  const guardArmed = useRef(false); // garde du bouton Retour armée

  // Une réservation est « en cours » dès que le client a commencé et ne l'a pas
  // finalisée : on le prévient avant de quitter la page.
  const dirty = step > 0 && !done && !quoteDone;

  // Envoie les coordonnées du prospect au commerce (fiable même à la fermeture).
  function fireLeadBeacon() {
    if (!activeRef.current) return;
    try {
      navigator.sendBeacon("/api/lead", JSON.stringify(leadRef.current));
    } catch {}
  }

  useEffect(() => {
    if (!dirty) return;

    // 1) Fermeture d'onglet / rechargement → dialogue natif + capture prospect
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      fireLeadBeacon();
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", fireLeadBeacon);

    // 2) Clic sur un lien interne quittant la réservation → popup personnalisée
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      const anchor = (e.target as HTMLElement).closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("tel:") || href.startsWith("mailto:") || href.startsWith("#")) return;
      if (anchor.target === "_blank") return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin === window.location.origin && url.pathname.startsWith("/reservation")) return;
      e.preventDefault();
      e.stopPropagation();
      pendingHref.current = url.origin === window.location.origin ? url.pathname + url.search : anchor.href;
      setLeaveOpen(true);
    };
    document.addEventListener("click", onClick, true);

    // 3) Bouton « Retour » du navigateur → popup de confirmation
    window.history.pushState(null, "", window.location.href);
    guardArmed.current = true;
    const onPopState = () => {
      if (!guardArmed.current) return;
      // On ré-empile pour garder le client sur la page, puis on demande.
      window.history.pushState(null, "", window.location.href);
      pendingHref.current = "__BACK__";
      setLeaveOpen(true);
    };
    window.addEventListener("popstate", onPopState);

    return () => {
      guardArmed.current = false;
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", fireLeadBeacon);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, [dirty]);

  // « Oui, quitter » : on capture le prospect puis on quitte réellement.
  function confirmLeave() {
    setLeaveOpen(false);
    guardArmed.current = false;
    fireLeadBeacon();
    const href = pendingHref.current;
    if (href === "__BACK__" || !href) {
      window.location.href = "/";
    } else if (href.startsWith("http")) {
      window.location.href = href;
    } else {
      router.push(href);
    }
  }

  const category = categories.find((c) => c.id === categoryId) ?? null;
  const service = services.find((s) => s.id === serviceId) ?? null;
  const basePrice =
    service && categoryId ? service.prices[categoryId] : undefined;
  const extras = optionsTotal(options, selectedOptions);
  const price = basePrice != null ? basePrice + extras : undefined;
  const discount = voucher?.discount ?? 0;
  const finalPrice = price != null ? Math.max(0, price - discount) : undefined;
  const chosenOptions = options.filter((o) => (selectedOptions[o.id] ?? 0) > 0);

  // Coordonnées valides = prospect capturable / notifiable au commerce
  const contactValid =
    !!firstName.trim() &&
    phone.trim().length >= 6 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  leadRef.current = {
    firstName,
    lastName,
    phone,
    email,
    serviceName: service?.name ?? null,
    categoryLabel: category?.label ?? null,
    startISO,
  };
  activeRef.current = dirty && contactValid;

  function applyVoucher() {
    if (!serviceId || !categoryId || !voucherCode.trim()) return;
    setVoucherError(null);
    setVoucherPending(true);
    (async () => {
      const res = await checkVoucher(
        voucherCode,
        serviceId,
        categoryId,
        optionsToInput(selectedOptions),
      );
      if (res.ok) {
        setVoucher({ label: res.label, discount: res.discount });
      } else {
        setVoucher(null);
        setVoucherError(res.error);
      }
      setVoucherPending(false);
    })();
  }

  function removeVoucher() {
    setVoucher(null);
    setVoucherCode("");
    setVoucherError(null);
  }

  // Capture les coordonnées dès que le client a saisi ses infos, avant
  // confirmation, pour pouvoir le relancer s'il abandonne. Silencieux.
  function goToRecap() {
    void saveLead({
      firstName,
      lastName,
      phone,
      email,
      serviceName: service?.name ?? null,
      categoryLabel: category?.label ?? null,
      startISO,
      step: 5,
    }).catch(() => {});
    setStep(5);
  }

  function loadSlots(date: string) {
    setDateStr(date);
    setStartISO(null);
    setSlots([]);
    setSlotsLoaded(false);
    if (!date || !serviceId) return;
    startTransition(async () => {
      const result = await getSlots(serviceId, date);
      setSlots(result);
      setSlotsLoaded(true);
    });
  }

  // Choix de date : le samedi bascule en demande de disponibilité.
  function pickDate(date: string) {
    if (date && new Date(`${date}T00:00:00`).getDay() === 6) {
      setDateStr(date);
      setStartISO(null);
      setRequestKind("DISPONIBILITE");
      setStep(QUOTE_STEP);
      return;
    }
    loadSlots(date);
  }

  function submit() {
    if (!serviceId || !categoryId || !startISO) return;
    setError(null);
    startTransition(async () => {
      const res = await createReservation({
        serviceId,
        categoryId,
        startISO,
        firstName,
        lastName,
        phone,
        email,
        makeModel,
        plate,
        notes,
        options: optionsToInput(selectedOptions),
        voucherCode: voucher ? voucherCode.trim() : undefined,
      });
      if (res.ok) {
        setDone(true);
      } else {
        setError(res.error);
      }
    });
  }

  function submitQuote() {
    if (!serviceId) return;
    setError(null);
    startTransition(async () => {
      const res = await createQuoteRequest({
        serviceId,
        categoryId: categoryId ?? undefined,
        firstName,
        lastName,
        phone,
        email,
        makeModel,
        message,
        kind: requestKind,
        preferredDate: requestKind === "DISPONIBILITE" ? dateStr : undefined,
      });
      if (res.ok) {
        setQuoteDone(true);
      } else {
        setError(res.error);
      }
    });
  }

  if (quoteDone) {
    return (
      <div className="bg-card rounded-2xl shadow-sm p-8 text-center">
        <div className="mx-auto w-14 h-14 rounded-full bg-success/15 text-success flex items-center justify-center text-3xl">
          ✓
        </div>
        <h2 className="text-xl font-bold mt-4">
          {requestKind === "DISPONIBILITE"
            ? "Demande de disponibilité envoyée !"
            : "Demande de devis envoyée !"}
        </h2>
        <p className="text-muted mt-2 text-sm">
          Merci {firstName}. Nous avons bien reçu votre demande pour{" "}
          {service?.name}.{" "}
          {requestKind === "DISPONIBILITE"
            ? "Nous vérifions nos disponibilités du samedi et vous recontactons très rapidement pour confirmer votre créneau."
            : "Notre équipe vous recontacte très rapidement avec une proposition personnalisée."}
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-block rounded-full bg-primary text-primary-fg font-semibold px-6 py-2.5 text-sm hover:opacity-90"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="bg-card rounded-2xl shadow-sm p-8 text-center">
        <div className="mx-auto w-14 h-14 rounded-full bg-success/15 text-success flex items-center justify-center text-3xl">
          ✓
        </div>
        <h2 className="text-xl font-bold mt-4">Rendez-vous confirmé !</h2>
        <p className="text-muted mt-2 text-sm">
          Merci {firstName}. Un email de confirmation vient de vous être envoyé,
          et un rappel vous parviendra avant le rendez-vous.
        </p>
        <p className="text-muted mt-2 text-sm">
          Retrouvez vos rendez-vous et factures dans votre espace membre.
        </p>
        <div className="mt-6 flex flex-wrap gap-3 justify-center">
          <Link
            href="/espace"
            className="inline-block rounded-full bg-accent text-accent-fg font-semibold px-6 py-2.5 text-sm hover:opacity-90"
          >
            Mon espace membre
          </Link>
          <Link
            href="/"
            className="inline-block rounded-full bg-primary text-primary-fg font-semibold px-6 py-2.5 text-sm hover:opacity-90"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Popup de confirmation avant de quitter */}
      {leaveOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="bg-card rounded-2xl shadow-xl max-w-sm w-full p-6 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-accent/15 text-accent flex items-center justify-center text-2xl">
              !
            </div>
            <h2 className="text-lg font-bold mt-4">
              Êtes-vous sûr de vouloir quitter votre réservation&nbsp;?
            </h2>
            <p className="text-sm text-muted mt-2">
              Votre rendez-vous n&apos;est pas encore confirmé. Si vous quittez
              maintenant, vos informations seront perdues.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                onClick={() => setLeaveOpen(false)}
                className="w-full rounded-full bg-accent text-accent-fg font-semibold px-5 py-3 text-sm hover:opacity-90"
              >
                Non, je veux continuer à réserver
              </button>
              <button
                onClick={confirmLeave}
                className="w-full rounded-full bg-border/60 text-muted font-medium px-5 py-2.5 text-sm hover:bg-border"
              >
                Oui
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stepper (masqué en mode devis) */}
      {step !== QUOTE_STEP && (
      <ol className="flex items-center gap-2 mb-6 text-xs">
        {STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center font-semibold ${
                i < step
                  ? "bg-success text-white"
                  : i === step
                    ? "bg-primary text-white"
                    : "bg-border text-muted"
              }`}
            >
              {i < step ? "✓" : i + 1}
            </span>
            <span
              className={`hidden sm:inline ${
                i === step ? "font-semibold" : "text-muted"
              }`}
            >
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <span className="w-4 h-px bg-border hidden sm:inline" />
            )}
          </li>
        ))}
      </ol>
      )}

      <div className="bg-card rounded-2xl shadow-sm p-6">
        {/* Mode demande : devis (teintage) ou disponibilité (samedi) */}
        {step === QUOTE_STEP && (
          <Section
            title={
              requestKind === "DISPONIBILITE"
                ? "Demander la disponibilité du samedi"
                : "Demander un devis"
            }
          >
            <p className="text-sm text-muted -mt-2 mb-4">
              {requestKind === "DISPONIBILITE"
                ? `Le samedi est sur demande. Laissez-nous vos coordonnées, nous vous confirmons rapidement un créneau${
                    dateStr
                      ? ` pour le ${new Date(`${dateStr}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}`
                      : ""
                  }.`
                : `${service?.name} — tarif sur devis. Laissez-nous vos coordonnées, nous vous recontactons rapidement.`}
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Prénom *" value={firstName} onChange={setFirstName} />
              <Field label="Nom" value={lastName} onChange={setLastName} />
              <Field label="Téléphone *" value={phone} onChange={setPhone} type="tel" />
              <Field label="Email *" value={email} onChange={setEmail} type="email" />
              <Field label="Véhicule (marque / modèle)" value={makeModel} onChange={setMakeModel} />
            </div>
            <div className="mt-3">
              <label className="block text-sm font-medium mb-1">
                Votre demande (optionnel)
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                placeholder={
                  requestKind === "DISPONIBILITE"
                    ? "Créneau souhaité (matin/après-midi), précisions…"
                    : "Type de teintage souhaité, teinte, vitres concernées…"
                }
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>

            {error && (
              <p className="mt-4 text-sm text-danger bg-danger/10 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between mt-6">
              <BackButton
                onClick={() => {
                  if (requestKind === "DISPONIBILITE") {
                    setStep(3);
                  } else {
                    setServiceId(null);
                    setStep(1);
                  }
                }}
              />
              <button
                onClick={submitQuote}
                disabled={
                  pending ||
                  !firstName.trim() ||
                  phone.trim().length < 6 ||
                  !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
                }
                className="rounded-full bg-accent text-accent-fg font-semibold px-7 py-2.5 text-sm hover:opacity-90 disabled:opacity-50"
              >
                {pending
                  ? "Envoi…"
                  : requestKind === "DISPONIBILITE"
                    ? "Envoyer ma demande de disponibilité"
                    : "Envoyer ma demande de devis"}
              </button>
            </div>
          </Section>
        )}

        {/* Étape 1 : catégorie */}
        {step === 0 && (
          <Section title="Quel est le gabarit de votre véhicule ?">
            <div className="grid sm:grid-cols-3 gap-3">
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setCategoryId(c.id);
                    setStep(1);
                  }}
                  className={`rounded-xl border p-4 text-left transition hover:border-accent ${
                    categoryId === c.id ? "border-accent ring-2 ring-accent/30" : "border-border"
                  }`}
                >
                  <span className="font-semibold">{c.label}</span>
                </button>
              ))}
            </div>
          </Section>
        )}

        {/* Étape 2 : prestation */}
        {step === 1 && (
          <Section title="Choisissez votre prestation">
            <div className="space-y-2">
              {services.map((s) => {
                const p = categoryId ? s.prices[categoryId] : undefined;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      setServiceId(s.id);
                      if (s.quoteOnly) setRequestKind("DEVIS");
                      setStep(s.quoteOnly ? QUOTE_STEP : 2);
                    }}
                    className={`w-full rounded-xl border p-4 text-left flex items-start justify-between gap-4 transition hover:border-accent ${
                      serviceId === s.id ? "border-accent ring-2 ring-accent/30" : "border-border"
                    }`}
                  >
                    <span>
                      <span className="font-semibold block">{s.name}</span>
                      {s.description && (
                        <span className="text-sm text-muted">{s.description}</span>
                      )}
                      <span className="text-xs text-accent font-medium block mt-1">
                        ~ {formatDuration(s.durationMin)}
                      </span>
                    </span>
                    {s.quoteOnly ? (
                      <span className="font-semibold text-accent whitespace-nowrap">
                        Sur devis
                      </span>
                    ) : (
                      p != null && (
                        <span className="font-bold whitespace-nowrap">
                          {formatPrice(p)}
                        </span>
                      )
                    )}
                  </button>
                );
              })}
            </div>
            <BackButton onClick={() => setStep(0)} />
          </Section>
        )}

        {/* Étape 3 : options */}
        {step === 2 && (
          <Section title="Des options en plus ?">
            {options.length === 0 ? (
              <p className="text-sm text-muted">Aucune option disponible.</p>
            ) : (
              <OptionsPicker
                options={options}
                selected={selectedOptions}
                onChange={setSelectedOptions}
              />
            )}
            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
              <span className="text-sm text-muted">
                Total estimé{" "}
                <strong className="text-foreground">
                  {price != null ? formatPrice(price) : "—"}
                </strong>
              </span>
            </div>
            <div className="flex items-center justify-between mt-4">
              <BackButton onClick={() => setStep(1)} />
              <NextButton
                onClick={() => {
                  loadSlots(dateStr);
                  setStep(3);
                }}
              />
            </div>
          </Section>
        )}

        {/* Étape 4 : date & créneau */}
        {step === 3 && (
          <Section title="Choisissez une date et un créneau">
            <label className="block text-sm font-medium mb-1">Date</label>
            <input
              type="date"
              min={todayStr()}
              value={dateStr}
              onChange={(e) => pickDate(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
            />
            <p className="text-xs text-muted mt-1.5">
              Le samedi&nbsp;: sur demande de disponibilité.
            </p>

            <div className="mt-4">
              {pending && <p className="text-sm text-muted">Recherche des créneaux…</p>}
              {!pending && slotsLoaded && slots.length === 0 && (
                <p className="text-sm text-danger">
                  Aucun créneau disponible ce jour-là. Essayez une autre date.
                </p>
              )}
              {slots.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {slots.map((s) => (
                    <button
                      key={s.startISO}
                      onClick={() => setStartISO(s.startISO)}
                      className={`rounded-lg border py-2 text-sm font-medium transition hover:border-accent ${
                        startISO === s.startISO
                          ? "border-accent bg-accent/10 ring-2 ring-accent/30"
                          : "border-border"
                      }`}
                    >
                      {s.time}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-6">
              <BackButton onClick={() => setStep(2)} />
              <NextButton disabled={!startISO} onClick={() => setStep(4)} />
            </div>
          </Section>
        )}

        {/* Étape 5 : coordonnées */}
        {step === 4 && (
          <Section title="Vos coordonnées">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Prénom *" value={firstName} onChange={setFirstName} />
              <Field label="Nom" value={lastName} onChange={setLastName} />
              <Field label="Téléphone *" value={phone} onChange={setPhone} type="tel" />
              <Field label="Email *" value={email} onChange={setEmail} type="email" />
              <Field label="Véhicule (marque / modèle)" value={makeModel} onChange={setMakeModel} />
              <Field label="Plaque" value={plate} onChange={setPlate} />
            </div>
            <div className="mt-3">
              <label className="block text-sm font-medium mb-1">Précisions (optionnel)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
            <div className="flex items-center justify-between mt-6">
              <BackButton onClick={() => setStep(3)} />
              <NextButton
                disabled={
                  !firstName.trim() ||
                  phone.trim().length < 6 ||
                  !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
                }
                onClick={goToRecap}
              />
            </div>
          </Section>
        )}

        {/* Étape 6 : confirmation */}
        {step === 5 && (
          <Section title="Récapitulatif">
            <dl className="divide-y divide-border text-sm">
              <Row label="Prestation" value={service?.name ?? "—"} />
              <Row label="Véhicule" value={category?.label ?? "—"} />
              <Row
                label="Date & heure"
                value={
                  startISO
                    ? new Date(startISO).toLocaleString("fr-FR", {
                        dateStyle: "full",
                        timeStyle: "short",
                      })
                    : "—"
                }
              />
              <Row label="Durée" value={service ? formatDuration(service.durationMin) : "—"} />
              {chosenOptions.length > 0 && (
                <Row
                  label="Prestation de base"
                  value={basePrice != null ? formatPrice(basePrice) : "—"}
                />
              )}
              {chosenOptions.map((o) => (
                <Row
                  key={o.id}
                  label={`+ ${o.name}${
                    o.hasQuantity ? ` ×${selectedOptions[o.id]}` : ""
                  }`}
                  value={formatPrice(o.price * (selectedOptions[o.id] ?? 1))}
                />
              ))}
              {voucher && (
                <>
                  <Row
                    label="Sous-total"
                    value={price != null ? formatPrice(price) : "—"}
                  />
                  <Row
                    label={`Code promo (${voucher.label})`}
                    value={`− ${formatPrice(discount)}`}
                    accent
                  />
                </>
              )}
              <Row
                label="Total"
                value={finalPrice != null ? formatPrice(finalPrice) : "—"}
                strong
              />
              <Row label="Client" value={`${firstName} ${lastName}`.trim()} />
              <Row label="Téléphone" value={phone} />
            </dl>

            {/* Code promo */}
            <div className="mt-4 border-t border-border pt-4">
              {voucher ? (
                <div className="flex items-center justify-between rounded-lg bg-success/10 px-3 py-2.5 text-sm">
                  <span className="font-medium text-success">
                    ✓ Code {voucherCode.trim().toUpperCase()} appliqué — {voucher.label}
                  </span>
                  <button
                    type="button"
                    onClick={removeVoucher}
                    className="text-xs font-medium text-muted hover:text-foreground"
                  >
                    Retirer
                  </button>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Vous avez un code promo ?
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={voucherCode}
                      onChange={(e) => {
                        setVoucherCode(e.target.value);
                        setVoucherError(null);
                      }}
                      placeholder="RG-XXXXX"
                      className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm uppercase outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={applyVoucher}
                      disabled={voucherPending || !voucherCode.trim()}
                      className="rounded-lg bg-primary text-primary-fg font-semibold px-4 py-2 text-sm hover:opacity-90 disabled:opacity-40"
                    >
                      {voucherPending ? "…" : "Appliquer"}
                    </button>
                  </div>
                  {voucherError && (
                    <p className="mt-2 text-sm text-danger">{voucherError}</p>
                  )}
                </div>
              )}
            </div>

            {error && (
              <p className="mt-4 text-sm text-danger bg-danger/10 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between mt-6">
              <BackButton
                onClick={() => {
                  removeVoucher();
                  setStep(4);
                }}
              />
              <button
                onClick={submit}
                disabled={pending}
                className="rounded-full bg-accent text-accent-fg font-semibold px-7 py-2.5 text-sm hover:opacity-90 disabled:opacity-60"
              >
                {pending ? "Envoi…" : "Confirmer le rendez-vous"}
              </button>
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-semibold text-lg mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
      />
    </div>
  );
}

function Row({
  label,
  value,
  strong,
  accent,
}: {
  label: string;
  value: string;
  strong?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="flex justify-between py-2.5">
      <dt className={accent ? "text-success" : "text-muted"}>{label}</dt>
      <dd
        className={`${strong ? "font-bold" : "font-medium"} ${
          accent ? "text-success" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="text-sm text-muted hover:text-foreground font-medium"
    >
      ← Retour
    </button>
  );
}

function NextButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="rounded-full bg-primary text-primary-fg font-semibold px-6 py-2.5 text-sm hover:opacity-90 disabled:opacity-40"
    >
      Continuer
    </button>
  );
}
