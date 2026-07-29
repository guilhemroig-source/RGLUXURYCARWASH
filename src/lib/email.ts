import { BUSINESS } from "@/lib/business";
import { formatPrice, formatDateTime, formatDate } from "@/lib/format";

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

type Recipient = { email: string; name?: string };

/**
 * Envoi d'email transactionnel via Brevo.
 * Si BREVO_API_KEY n'est pas défini, on se contente de logguer (dev / no-op),
 * ce qui n'envoie rien et n'échoue jamais.
 */
async function sendEmail(opts: {
  to: Recipient[];
  subject: string;
  html: string;
}): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL ?? BUSINESS.email;

  if (!apiKey) {
    console.log(
      `[email] (non envoyé — BREVO_API_KEY absent) → ${opts.to
        .map((r) => r.email)
        .join(", ")} : ${opts.subject}`,
    );
    return;
  }

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: BUSINESS.name, email: senderEmail },
        to: opts.to,
        subject: opts.subject,
        htmlContent: opts.html,
      }),
    });
    if (!res.ok) {
      console.error(`[email] échec Brevo ${res.status}: ${await res.text()}`);
    }
  } catch (err) {
    console.error("[email] erreur d'envoi:", err);
  }
}

function layout(title: string, body: string): string {
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#20242b">
    <div style="background:#2b2e33;padding:20px;text-align:center;border-radius:12px 12px 0 0">
      <span style="color:#2a78b7;font-weight:bold;letter-spacing:2px;font-size:12px">RG LUXURY</span>
      <div style="color:#fff;font-weight:bold;font-size:18px">Car Wash</div>
    </div>
    <div style="border:1px solid #e3e4e0;border-top:none;padding:24px;border-radius:0 0 12px 12px">
      <h1 style="font-size:20px;margin:0 0 12px">${title}</h1>
      ${body}
      <hr style="border:none;border-top:1px solid #eee;margin:20px 0"/>
      <p style="font-size:12px;color:#888;margin:0">
        ${BUSINESS.name} · ${BUSINESS.address}<br/>
        ${BUSINESS.phone}
      </p>
    </div>
  </div>`;
}

export type BookingEmailData = {
  customerEmail: string | null;
  customerName: string;
  serviceName: string;
  categoryLabel: string;
  startAt: Date;
  price: number;
  discount?: number;
};

/** Email de confirmation envoyé au client après réservation. */
export async function sendBookingConfirmation(
  data: BookingEmailData,
): Promise<void> {
  if (!data.customerEmail) return; // pas d'email fourni → rien à envoyer

  const body = `
    <p>Bonjour ${data.customerName},</p>
    <p>Votre rendez-vous est confirmé. Voici le récapitulatif :</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <tr><td style="padding:6px 0;color:#6b7280">Prestation</td><td style="text-align:right;font-weight:600">${data.serviceName}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280">Véhicule</td><td style="text-align:right">${data.categoryLabel}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280">Date & heure</td><td style="text-align:right;font-weight:600">${formatDateTime(data.startAt)}</td></tr>
      ${
        data.discount && data.discount > 0
          ? `<tr><td style="padding:6px 0;color:#6b7280">Sous-total</td><td style="text-align:right">${formatPrice(data.price + data.discount)}</td></tr>
      <tr><td style="padding:6px 0;color:#2a9d5b">Remise code promo</td><td style="text-align:right;color:#2a9d5b;font-weight:600">− ${formatPrice(data.discount)}</td></tr>`
          : ""
      }
      <tr><td style="padding:6px 0;color:#6b7280">Tarif</td><td style="text-align:right;font-weight:700">${formatPrice(data.price)}</td></tr>
    </table>
    <p style="margin-top:16px">Le règlement s'effectue sur place. À très bientôt&nbsp;!</p>
    <p style="font-size:13px;color:#6b7280">Pour annuler ou modifier, appelez-nous au ${BUSINESS.phone}.</p>
  `;

  await sendEmail({
    to: [{ email: data.customerEmail, name: data.customerName }],
    subject: `Confirmation de votre rendez-vous — ${BUSINESS.name}`,
    html: layout("Rendez-vous confirmé ✓", body),
  });
}

/** Email annonçant un bon gagné (fidélité ou roue de la fortune). */
export async function sendVoucherEmail(data: {
  email: string | null;
  name?: string;
  code: string;
  label: string;
  reason?: string;
}): Promise<void> {
  if (!data.email) return;

  const body = `
    ${data.reason ? `<p>${data.reason}</p>` : ""}
    <p>Vous avez gagné&nbsp;: <strong>${data.label}</strong></p>
    <div style="text-align:center;margin:20px 0">
      <span style="display:inline-block;background:#e8f1f9;color:#2a78b7;font-size:24px;font-weight:bold;letter-spacing:3px;padding:14px 24px;border-radius:12px;border:2px dashed #2a78b7">
        ${data.code}
      </span>
    </div>
    <p style="font-size:14px">Présentez ce code lors de votre prochaine visite pour en profiter.</p>
  `;

  await sendEmail({
    to: [{ email: data.email, name: data.name }],
    subject: `🎁 Votre bon ${data.label} — ${BUSINESS.name}`,
    html: layout("Vous avez gagné un bon !", body),
  });
}

/** Lien magique de connexion à l'espace membre. */
export async function sendMemberLink(data: {
  email: string;
  name?: string;
  url: string;
}): Promise<void> {
  const body = `
    <p>Bonjour ${data.name ?? ""},</p>
    <p>Voici votre lien de connexion à votre espace membre ${BUSINESS.name}.
    Vous y retrouverez l'historique de vos rendez-vous et vos factures.</p>
    <div style="text-align:center;margin:22px 0">
      <a href="${data.url}" style="display:inline-block;background:#2a78b7;color:#fff;text-decoration:none;font-weight:bold;padding:12px 26px;border-radius:999px">
        Accéder à mon espace
      </a>
    </div>
    <p style="font-size:13px;color:#6b7280">Ce lien est valable 30 minutes. Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>
  `;

  await sendEmail({
    to: [{ email: data.email, name: data.name }],
    subject: `Votre accès espace membre — ${BUSINESS.name}`,
    html: layout("Connexion à votre espace", body),
  });
}

/** Rappel la veille du rendez-vous. */
export async function sendAppointmentReminder(data: {
  customerEmail: string | null;
  customerName: string;
  serviceName: string;
  startAt: Date;
}): Promise<void> {
  if (!data.customerEmail) return;

  const body = `
    <p>Bonjour ${data.customerName},</p>
    <p>Petit rappel : vous avez rendez-vous chez ${BUSINESS.name}.</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <tr><td style="padding:6px 0;color:#6b7280">Prestation</td><td style="text-align:right;font-weight:600">${data.serviceName}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280">Date & heure</td><td style="text-align:right;font-weight:700">${formatDateTime(data.startAt)}</td></tr>
    </table>
    <p style="margin-top:16px">À très bientôt&nbsp;! En cas d'empêchement, appelez-nous au ${BUSINESS.phone}.</p>
  `;

  await sendEmail({
    to: [{ email: data.customerEmail, name: data.customerName }],
    subject: `Rappel de votre rendez-vous demain — ${BUSINESS.name}`,
    html: layout("Rappel de rendez-vous", body),
  });
}

export type QuoteEmailData = {
  kind?: "DEVIS" | "DISPONIBILITE";
  serviceName: string;
  categoryLabel?: string | null;
  preferredDate?: string | null; // YYYY-MM-DD (demande de disponibilité)
  firstName: string;
  lastName?: string | null;
  phone: string;
  email: string;
  makeModel?: string | null;
  message?: string | null;
};

function prettyDate(d?: string | null): string | null {
  if (!d) return null;
  const date = new Date(`${d}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return formatDate(date);
}

/** Notification interne au commerce : nouvelle demande (devis ou disponibilité). */
export async function sendQuoteRequestToBusiness(
  data: QuoteEmailData,
): Promise<void> {
  const isDispo = data.kind === "DISPONIBILITE";
  const fullName = `${data.firstName} ${data.lastName ?? ""}`.trim();
  const dateLabel = prettyDate(data.preferredDate);
  const body = `
    <p>${isDispo ? "Nouvelle demande de disponibilité (samedi) reçue" : "Nouvelle demande de devis reçue"}&nbsp;:</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <tr><td style="padding:6px 0;color:#6b7280">Prestation</td><td style="text-align:right;font-weight:600">${data.serviceName}</td></tr>
      ${data.categoryLabel ? `<tr><td style="padding:6px 0;color:#6b7280">Véhicule</td><td style="text-align:right">${data.categoryLabel}</td></tr>` : ""}
      ${isDispo && dateLabel ? `<tr><td style="padding:6px 0;color:#6b7280">Jour souhaité</td><td style="text-align:right;font-weight:600">${dateLabel}</td></tr>` : ""}
      ${data.makeModel ? `<tr><td style="padding:6px 0;color:#6b7280">Modèle</td><td style="text-align:right">${data.makeModel}</td></tr>` : ""}
      <tr><td style="padding:6px 0;color:#6b7280">Client</td><td style="text-align:right;font-weight:600">${fullName}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280">Téléphone</td><td style="text-align:right">${data.phone}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280">Email</td><td style="text-align:right">${data.email}</td></tr>
    </table>
    ${data.message ? `<p style="margin-top:12px"><strong>Message&nbsp;:</strong><br/>${data.message}</p>` : ""}
    <p style="font-size:13px;color:#6b7280;margin-top:16px">${isDispo ? "Recontactez le client pour confirmer le créneau du samedi." : "Recontactez le client pour établir le devis."}</p>
  `;
  await sendEmail({
    to: [{ email: BUSINESS.email, name: BUSINESS.name }],
    subject: isDispo
      ? `Demande de disponibilité samedi — ${data.serviceName}${dateLabel ? ` (${dateLabel})` : ""}`
      : `Nouvelle demande de devis — ${data.serviceName}`,
    html: layout(isDispo ? "Demande de disponibilité" : "Demande de devis", body),
  });
}

/** Accusé de réception envoyé au client après sa demande. */
export async function sendQuoteConfirmation(
  data: QuoteEmailData,
): Promise<void> {
  const isDispo = data.kind === "DISPONIBILITE";
  const dateLabel = prettyDate(data.preferredDate);
  const body = isDispo
    ? `
    <p>Bonjour ${data.firstName},</p>
    <p>Nous avons bien reçu votre demande de disponibilité pour un <strong>${data.serviceName}</strong>${
      dateLabel ? ` le <strong>${dateLabel}</strong>` : " un samedi"
    }.</p>
    <p>Le samedi fonctionne sur demande&nbsp;: nous vérifions nos disponibilités et vous recontactons très rapidement pour confirmer votre créneau.</p>
    <p style="font-size:13px;color:#6b7280">Une question&nbsp;? Appelez-nous au ${BUSINESS.phone}.</p>
  `
    : `
    <p>Bonjour ${data.firstName},</p>
    <p>Nous avons bien reçu votre demande de devis pour&nbsp;: <strong>${data.serviceName}</strong>${
      data.categoryLabel ? ` (${data.categoryLabel})` : ""
    }.</p>
    <p>Notre équipe vous recontacte très rapidement avec une proposition personnalisée.</p>
    <p style="font-size:13px;color:#6b7280">Une question&nbsp;? Appelez-nous au ${BUSINESS.phone}.</p>
  `;
  await sendEmail({
    to: [{ email: data.email, name: data.firstName }],
    subject: isDispo
      ? `Votre demande de disponibilité — ${BUSINESS.name}`
      : `Votre demande de devis — ${BUSINESS.name}`,
    html: layout(
      isDispo ? "Demande de disponibilité reçue ✓" : "Demande de devis reçue ✓",
      body,
    ),
  });
}

/** Notification au commerce : un prospect a abandonné à l'étape coordonnées. */
export async function sendLeadNotificationToBusiness(data: {
  firstName: string;
  lastName?: string | null;
  phone?: string | null;
  email: string;
  serviceName?: string | null;
  categoryLabel?: string | null;
  startISO?: string | null;
}): Promise<void> {
  const fullName = `${data.firstName} ${data.lastName ?? ""}`.trim();
  const slot =
    data.startISO && !Number.isNaN(new Date(data.startISO).getTime())
      ? formatDateTime(new Date(data.startISO))
      : null;
  const body = `
    <p>Un client a saisi ses coordonnées mais <strong>n'a pas finalisé sa réservation</strong>. Recontactez-le pour conclure&nbsp;:</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <tr><td style="padding:6px 0;color:#6b7280">Client</td><td style="text-align:right;font-weight:600">${fullName}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280">Téléphone</td><td style="text-align:right;font-weight:600">${data.phone ?? "—"}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280">Email</td><td style="text-align:right">${data.email}</td></tr>
      ${data.serviceName ? `<tr><td style="padding:6px 0;color:#6b7280">Prestation</td><td style="text-align:right">${data.serviceName}${data.categoryLabel ? ` · ${data.categoryLabel}` : ""}</td></tr>` : ""}
      ${slot ? `<tr><td style="padding:6px 0;color:#6b7280">Créneau visé</td><td style="text-align:right">${slot}</td></tr>` : ""}
    </table>
    <p style="font-size:13px;color:#6b7280;margin-top:16px">Un simple appel suffit souvent à transformer ce prospect en client. 📞</p>
  `;
  await sendEmail({
    to: [{ email: BUSINESS.email, name: BUSINESS.name }],
    subject: `Prospect à rappeler — ${fullName} (${data.phone ?? data.email})`,
    html: layout("Réservation abandonnée", body),
  });
}

/** Relance d'une réservation abandonnée (coordonnées saisies, non finalisée). */
export async function sendAbandonedBookingEmail(data: {
  email: string | null;
  name: string;
  serviceName?: string | null;
  bookingUrl: string;
}): Promise<void> {
  if (!data.email) return;

  const body = `
    <p>Bonjour ${data.name},</p>
    <p>Vous avez commencé une réservation chez ${BUSINESS.name}${
      data.serviceName ? ` pour <strong>${data.serviceName}</strong>` : ""
    } mais vous ne l'avez pas finalisée. 🚗</p>
    <p>Votre créneau vous attend&nbsp;: reprenez là où vous vous étiez arrêté en un clic.</p>
    <div style="text-align:center;margin:22px 0">
      <a href="${data.bookingUrl}" style="display:inline-block;background:#2a78b7;color:#fff;text-decoration:none;font-weight:bold;padding:12px 26px;border-radius:999px">
        Finaliser ma réservation
      </a>
    </div>
    <p style="font-size:13px;color:#6b7280">Une question&nbsp;? Appelez-nous au ${BUSINESS.phone}, on s'occupe de tout.</p>
  `;

  await sendEmail({
    to: [{ email: data.email, name: data.name }],
    subject: `Vous avez oublié quelque chose — ${BUSINESS.name}`,
    html: layout("Finalisez votre réservation", body),
  });
}

/** Email de demande d'avis Google après une prestation réalisée. */
export async function sendReviewRequest(data: {
  email: string | null;
  name: string;
}): Promise<void> {
  if (!data.email) return;

  const body = `
    <p>Bonjour ${data.name},</p>
    <p>Merci d'avoir choisi ${BUSINESS.name} ! Nous espérons que votre véhicule
    vous a fait forte impression. ✨</p>
    <p>Votre avis compte énormément&nbsp;: prendriez-vous 30 secondes pour nous
    laisser une note sur Google&nbsp;?</p>
    <div style="text-align:center;margin:22px 0">
      <a href="${BUSINESS.googleReviewUrl}" style="display:inline-block;background:#2a78b7;color:#fff;text-decoration:none;font-weight:bold;padding:12px 26px;border-radius:999px">
        ⭐ Laisser un avis Google
      </a>
    </div>
    <p style="font-size:13px;color:#6b7280">Un grand merci pour votre soutien !</p>
  `;

  await sendEmail({
    to: [{ email: data.email, name: data.name }],
    subject: `Votre avis nous intéresse — ${BUSINESS.name}`,
    html: layout("Comment s'est passée votre visite ?", body),
  });
}

/** Email de rappel : il est temps de faire nettoyer son véhicule. */
export async function sendCleaningReminder(data: {
  email: string | null;
  name: string;
  weeksSince: number;
  bookingUrl: string;
}): Promise<void> {
  if (!data.email) return;

  const body = `
    <p>Bonjour ${data.name},</p>
    <p>Cela fait environ ${data.weeksSince} semaines depuis votre dernier passage.
    Votre véhicule mérite un petit coup de neuf&nbsp;! 🚗✨</p>
    <div style="text-align:center;margin:20px 0">
      <a href="${data.bookingUrl}" style="display:inline-block;background:#2a78b7;color:#fff;text-decoration:none;font-weight:bold;padding:12px 26px;border-radius:999px">
        Réserver un créneau
      </a>
    </div>
    <p style="font-size:13px;color:#6b7280">Vous pouvez aussi nous appeler au ${BUSINESS.phone}.</p>
  `;

  await sendEmail({
    to: [{ email: data.email, name: data.name }],
    subject: `Il est temps de chouchouter votre véhicule — ${BUSINESS.name}`,
    html: layout("Votre véhicule a besoin d'un nettoyage", body),
  });
}
