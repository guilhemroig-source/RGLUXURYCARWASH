"use client";

import { useEffect, useRef, useState } from "react";
import { WHEEL_SEGMENTS } from "@/lib/wheel";
import { spinWheel, type SpinResult } from "@/lib/wheel-actions";

const SIZE = 280;
const C = SIZE / 2;
const R = 130;
const SEG = 360 / WHEEL_SEGMENTS.length;
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const STORAGE_KEY = "rg_wheel_last";

// Angle (deg, sens horaire depuis le haut) -> point
function pt(angle: number, radius: number) {
  const rad = (angle * Math.PI) / 180;
  return { x: C + radius * Math.sin(rad), y: C - radius * Math.cos(rad) };
}

function slicePath(i: number) {
  const a0 = i * SEG;
  const a1 = (i + 1) * SEG;
  const p0 = pt(a0, R);
  const p1 = pt(a1, R);
  return `M ${C} ${C} L ${p0.x} ${p0.y} A ${R} ${R} 0 0 1 ${p1.x} ${p1.y} Z`;
}

export function WheelPopup() {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<"intro" | "spinning" | "done">("intro");
  const [email, setEmail] = useState("");
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let last = 0;
    try {
      last = Number(localStorage.getItem(STORAGE_KEY) ?? 0);
    } catch {}
    if (Date.now() - last > COOLDOWN_MS) {
      const t = setTimeout(() => setOpen(true), 3500);
      return () => clearTimeout(t);
    }
  }, []);

  function remember() {
    try {
      localStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch {}
  }

  function close() {
    remember();
    setOpen(false);
  }

  async function spin() {
    setError(null);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError("Entrez un email valide pour recevoir votre bon.");
      return;
    }
    setPhase("spinning");
    try {
      const res = await spinWheel(email);
      const target = 360 * 6 + (360 - (res.index * SEG + SEG / 2));
      setRotation(target);
      timer.current = setTimeout(() => {
        setResult(res);
        setPhase("done");
        remember();
      }, 4300);
    } catch {
      setPhase("intro");
      setError("Un souci est survenu. Réessayez.");
    }
  }

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="relative bg-card rounded-3xl shadow-2xl w-full max-w-md p-6 text-center">
        <button
          onClick={close}
          aria-label="Fermer"
          className="absolute top-3 right-4 text-muted hover:text-foreground text-2xl leading-none"
        >
          ×
        </button>

        <h2 className="text-xl font-bold">Tentez votre chance ! 🎁</h2>
        <p className="text-sm text-muted mt-1">
          Tournez la roue et gagnez une remise ou un lavage offert.
        </p>

        {/* Roue */}
        <div className="relative mx-auto my-6" style={{ width: SIZE, height: SIZE }}>
          {/* pointeur */}
          <div className="absolute left-1/2 -translate-x-1/2 -top-1 z-10">
            <div
              style={{
                width: 0,
                height: 0,
                borderLeft: "12px solid transparent",
                borderRight: "12px solid transparent",
                borderTop: "20px solid #c0392b",
              }}
            />
          </div>
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            width={SIZE}
            height={SIZE}
            className="drop-shadow-lg"
          >
            <g
              style={{
                transformOrigin: `${C}px ${C}px`,
                transform: `rotate(${rotation}deg)`,
                transition:
                  phase === "intro"
                    ? "none"
                    : "transform 4s cubic-bezier(0.16,0.84,0.30,1)",
              }}
            >
              {WHEEL_SEGMENTS.map((seg, i) => {
                const mid = i * SEG + SEG / 2;
                const lp = pt(mid, R * 0.62);
                return (
                  <g key={i}>
                    <path d={slicePath(i)} fill={seg.color} stroke="#fff" strokeWidth={2} />
                    <text
                      x={lp.x}
                      y={lp.y}
                      fill="#fff"
                      fontSize="11"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${mid} ${lp.x} ${lp.y})`}
                    >
                      {seg.label}
                    </text>
                  </g>
                );
              })}
              <circle cx={C} cy={C} r={20} fill="#fff" stroke="#2a78b7" strokeWidth={3} />
            </g>
          </svg>
        </div>

        {phase !== "done" && (
          <div className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="votre@email.fr"
              disabled={phase === "spinning"}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-center outline-none focus:border-accent"
            />
            {error && <p className="text-sm text-danger">{error}</p>}
            <button
              onClick={spin}
              disabled={phase === "spinning"}
              className="w-full rounded-full bg-accent text-accent-fg font-semibold py-3 hover:opacity-90 disabled:opacity-60"
            >
              {phase === "spinning" ? "La roue tourne…" : "Tourner la roue"}
            </button>
            <p className="text-[11px] text-muted">
              Un seul tour par semaine. Bon valable 60 jours.
            </p>
          </div>
        )}

        {phase === "done" && result && (
          <div className="space-y-3">
            {result.win ? (
              <>
                <p className="text-lg font-bold text-success">
                  Gagné : {result.label} !
                </p>
                {result.code && (
                  <div className="font-mono text-2xl font-bold tracking-widest text-accent bg-accent-soft rounded-xl py-3 border-2 border-dashed border-accent">
                    {result.code}
                  </div>
                )}
                <p className="text-sm text-muted">
                  Votre code a été envoyé par email. Présentez-le lors de votre visite.
                </p>
              </>
            ) : (
              <p className="text-base font-semibold">
                {result.label} — pas de chance cette fois ! Revenez la semaine prochaine.
              </p>
            )}
            <button
              onClick={close}
              className="w-full rounded-full bg-primary text-primary-fg font-semibold py-3 hover:opacity-90"
            >
              Fermer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
