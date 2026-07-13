"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { CategoryDTO, ServiceWithPrices, OptionDTO } from "@/lib/catalog";
import { formatPrice, formatDuration } from "@/lib/format";
import type { Slot } from "@/lib/availability";
import { getAdminSlots, createAdminBooking } from "../actions";
import {
  OptionsPicker,
  optionsToInput,
  optionsTotal,
} from "@/app/reservation/options-picker";

type Props = {
  categories: CategoryDTO[];
  services: ServiceWithPrices[];
  options: OptionDTO[];
};

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function NewBookingForm({ categories, services, options }: Props) {
  const router = useRouter();
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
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

  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const service = services.find((s) => s.id === serviceId);
  const basePrice = service && categoryId ? service.prices[categoryId] : undefined;
  const price =
    basePrice != null ? basePrice + optionsTotal(options, selectedOptions) : undefined;

  function loadSlots(date: string, svc = serviceId) {
    setDateStr(date);
    setStartISO(null);
    setSlots([]);
    setSlotsLoaded(false);
    if (!date || !svc) return;
    startTransition(async () => {
      const result = await getAdminSlots(svc, date);
      setSlots(result);
      setSlotsLoaded(true);
    });
  }

  function submit() {
    if (!serviceId || !categoryId || !startISO) {
      setError("Sélectionnez une prestation et un créneau.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await createAdminBooking({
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
      });
      if (res.ok) {
        router.push("/admin");
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div className="bg-card rounded-2xl shadow-sm p-6 space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Gabarit</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Prestation</label>
          <select
            value={serviceId}
            onChange={(e) => {
              setServiceId(e.target.value);
              if (dateStr) loadSlots(dateStr, e.target.value);
            }}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatDuration(s.durationMin)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {options.length > 0 && (
        <details className="rounded-lg border border-border p-3">
          <summary className="text-sm font-medium cursor-pointer">
            Options / suppléments
          </summary>
          <div className="mt-3">
            <OptionsPicker
              options={options}
              selected={selectedOptions}
              onChange={setSelectedOptions}
            />
          </div>
        </details>
      )}

      {price != null && (
        <p className="text-sm text-muted">
          Total : <strong className="text-foreground">{formatPrice(price)}</strong>
        </p>
      )}

      <div>
        <label className="block text-sm font-medium mb-1">Date</label>
        <input
          type="date"
          min={todayStr()}
          value={dateStr}
          onChange={(e) => loadSlots(e.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />
        <div className="mt-3">
          {pending && !slotsLoaded && (
            <p className="text-sm text-muted">Recherche des créneaux…</p>
          )}
          {slotsLoaded && slots.length === 0 && (
            <p className="text-sm text-danger">Aucun créneau ce jour-là.</p>
          )}
          {slots.length > 0 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {slots.map((s) => (
                <button
                  key={s.startISO}
                  type="button"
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
      </div>

      <div className="grid sm:grid-cols-2 gap-3 border-t border-border pt-5">
        <Field label="Prénom *" value={firstName} onChange={setFirstName} />
        <Field label="Nom" value={lastName} onChange={setLastName} />
        <Field label="Téléphone *" value={phone} onChange={setPhone} type="tel" />
        <Field label="Email" value={email} onChange={setEmail} type="email" />
        <Field label="Véhicule" value={makeModel} onChange={setMakeModel} />
        <Field label="Plaque" value={plate} onChange={setPlate} />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />
      </div>

      {error && (
        <p className="text-sm text-danger bg-danger/10 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <button
        onClick={submit}
        disabled={pending || !startISO || !firstName.trim() || phone.trim().length < 6}
        className="rounded-full bg-accent text-accent-fg font-semibold px-7 py-2.5 text-sm hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Enregistrement…" : "Créer le rendez-vous"}
      </button>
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
