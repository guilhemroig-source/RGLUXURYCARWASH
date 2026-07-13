import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const db = new PrismaClient({ adapter });

// Catégories de véhicule (ordre = colonnes de la grille tarifaire)
const CATEGORIES = ["Compacte", "Berline", "Break & SUV"];

// Prestations : durée + prix par catégorie [Compacte, Berline, Break & SUV]
const SERVICES: {
  name: string;
  description?: string;
  durationMin: number;
  prices: [number, number, number];
}[] = [
  {
    name: "Nettoyage complet",
    description: "Intérieur + extérieur complet",
    durationMin: 120,
    prices: [80, 100, 120],
  },
  {
    name: "Nettoyage extérieur",
    description:
      "Shampoing carrosserie, jantes, décontamination, séchage microfibre",
    durationMin: 60,
    prices: [40, 50, 60],
  },
  {
    name: "Nettoyage intérieur",
    description: "Aspiration, shampoing tissus, plastiques, coffre",
    durationMin: 120,
    prices: [50, 60, 70],
  },
  {
    name: "Traitement céramique",
    description: "Protection longue durée, effet hydrophobe, brillance",
    durationMin: 180,
    prices: [200, 250, 300],
  },
  // Teintage : prix identique quelle que soit la catégorie
  {
    name: "Teintage vitres avant",
    durationMin: 60,
    prices: [160, 160, 160],
  },
  {
    name: "Teintage vitres arrière",
    durationMin: 60,
    prices: [200, 200, 200],
  },
  {
    name: "Teintage vitres complet",
    durationMin: 60,
    prices: [300, 300, 300],
  },
];

// Horaires : 0=dimanche ... 6=samedi (minutes depuis minuit)
const HOURS: { weekday: number; isOpen: boolean; openMin: number; closeMin: number }[] = [
  { weekday: 0, isOpen: false, openMin: 0, closeMin: 0 }, // dimanche fermé
  { weekday: 1, isOpen: true, openMin: 7 * 60, closeMin: 18 * 60 },
  { weekday: 2, isOpen: true, openMin: 7 * 60, closeMin: 18 * 60 },
  { weekday: 3, isOpen: true, openMin: 7 * 60, closeMin: 18 * 60 },
  { weekday: 4, isOpen: true, openMin: 7 * 60, closeMin: 18 * 60 },
  { weekday: 5, isOpen: true, openMin: 7 * 60, closeMin: 18 * 60 },
  { weekday: 6, isOpen: true, openMin: 8 * 60, closeMin: 17 * 60 }, // samedi
];

async function main() {
  // --- Admin ---
  const email = process.env.ADMIN_EMAIL ?? "admin@rgluxurycarwash.fr";
  const password = process.env.ADMIN_PASSWORD ?? "admin1234";
  const hashed = await bcrypt.hash(password, 10);
  await db.user.upsert({
    where: { email },
    update: {},
    create: { email, name: "Guilhem", password: hashed, role: "ADMIN" },
  });
  console.log(`✓ Admin : ${email} (mot de passe : ${password})`);

  // --- Catalogue (idempotent : on ne recrée pas si déjà présent) ---
  const existing = await db.vehicleCategory.count();
  if (existing === 0) {
    const categories = [];
    for (let i = 0; i < CATEGORIES.length; i++) {
      categories.push(
        await db.vehicleCategory.create({
          data: { label: CATEGORIES[i], sortKey: i },
        }),
      );
    }

    for (let s = 0; s < SERVICES.length; s++) {
      const svc = SERVICES[s];
      const service = await db.service.create({
        data: {
          name: svc.name,
          description: svc.description ?? null,
          durationMin: svc.durationMin,
          sortKey: s,
        },
      });
      for (let i = 0; i < categories.length; i++) {
        await db.servicePrice.create({
          data: {
            serviceId: service.id,
            categoryId: categories[i].id,
            price: svc.prices[i],
          },
        });
      }
    }
    console.log(`✓ Catalogue : ${CATEGORIES.length} catégories, ${SERVICES.length} prestations`);
  } else {
    console.log("• Catalogue déjà présent, ignoré");
  }

  // --- Horaires ---
  for (const h of HOURS) {
    await db.businessHours.upsert({
      where: { weekday: h.weekday },
      update: { isOpen: h.isOpen, openMin: h.openMin, closeMin: h.closeMin },
      create: h,
    });
  }
  console.log("✓ Horaires d'ouverture configurés");

  // --- Options / suppléments ---
  if ((await db.serviceOption.count()) === 0) {
    const OPTIONS = [
      { name: "Retrait poils de chien", price: 25, group: "INTERIEUR", hasQuantity: false },
      { name: "Retrait sable moquette", price: 25, group: "INTERIEUR", hasQuantity: false },
      { name: "Nettoyage vitres", price: 10, group: "INTERIEUR", hasQuantity: false },
      { name: "Nettoyage en profondeur des sièges", price: 15, group: "INTERIEUR", hasQuantity: false },
      { name: "Nettoyage siège auto bébé", price: 10, group: "INTERIEUR", hasQuantity: true },
      { name: "Finition extra brillance", price: 20, group: "EXTERIEUR", hasQuantity: false },
      { name: "Traitement hydrophobe des vitres", price: 20, group: "EXTERIEUR", hasQuantity: false },
      { name: "Niveau lave-glace", price: 5, group: "BOTH", hasQuantity: false },
      { name: "Gonflage des pneus", price: 5, group: "BOTH", hasQuantity: false },
    ] as const;
    for (let i = 0; i < OPTIONS.length; i++) {
      const o = OPTIONS[i];
      await db.serviceOption.create({
        data: { name: o.name, price: o.price, group: o.group, hasQuantity: o.hasQuantity, sortKey: i },
      });
    }
    console.log(`✓ Options : ${OPTIONS.length} suppléments`);
  } else {
    console.log("• Options déjà présentes, ignoré");
  }
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
