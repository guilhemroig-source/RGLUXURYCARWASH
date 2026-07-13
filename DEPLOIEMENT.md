# Déploiement — RG Luxury Car Wash (Railway + PostgreSQL)

L'application est prête pour la production : PostgreSQL, migration d'init, build
vérifié, `railway.json` et scripts en place. Voici les étapes à réaliser (elles
nécessitent **vos comptes** GitHub / Railway / OVH).

## 0. Prérequis
- Un compte **GitHub** (pour héberger le code).
- Un compte **Railway** (https://railway.app).
- L'accès à la zone DNS du domaine **rgluxurycarwash.com** chez **OVH**.

## 1. Pousser le code sur GitHub
Depuis `~/rg-carwash` :
```bash
git add -A
git commit -m "App prête pour la production (PostgreSQL)"
gh repo create rg-carwash --private --source=. --push   # ou créez le repo à la main
```

## 2. Créer le projet Railway
1. Railway → **New Project** → **Deploy from GitHub repo** → sélectionnez `rg-carwash`.

> **Base de données** : elle est déjà prête (Neon, projet **rg-carwash-prod**,
> déjà migré + seedé). Pas besoin d'ajouter un Postgres Railway — on réutilise
> l'URL Neon de prod (dans `.env.production.local`).

## 3. Variables d'environnement (service web)
| Variable | Valeur |
|---|---|
| `DATABASE_URL` | l'URL Neon **prod** (contenu de `.env.production.local`) |
| `AUTH_SECRET` | une clé longue — générez : `openssl rand -base64 32` |
| `ADMIN_EMAIL` | `admin@rgluxurycarwash.fr` (ou le vôtre) |
| `ADMIN_PASSWORD` | un mot de passe fort (pour la 1ʳᵉ connexion admin) |
| `NEXT_PUBLIC_SITE_URL` | `https://www.rgluxurycarwash.com` |
| `CRON_SECRET` | une chaîne secrète (pour l'endpoint de rappels) |
| `BREVO_API_KEY` | votre clé API Brevo (laisser vide = pas d'envoi d'emails) |
| `BREVO_SENDER_EMAIL` | un expéditeur **validé** dans Brevo |

## 4. Déploiement
Railway lit `railway.json` : il exécute `npm run build`, puis au démarrage
`prisma migrate deploy && next start` — les **tables sont créées automatiquement**
à partir de la migration `prisma/migrations`.

## 5. Initialiser les données
Déjà fait : la base **prod Neon** contient le compte admin, le catalogue
(prestations, tarifs, options) et les horaires. Rien à faire.
> Pensez à **changer le mot de passe admin** après la 1ʳᵉ connexion, via
> **Admin → Compte** (ou en définissant `ADMIN_PASSWORD` et en relançant le seed).

## 6. Domaine OVH
1. Railway → service web → **Settings** → **Networking** → **Custom Domain** →
   ajoutez `www.rgluxurycarwash.com`. Railway affiche une **cible CNAME**.
2. Dans OVH → zone DNS de `rgluxurycarwash.com` :
   - **CNAME** `www` → la cible fournie par Railway.
   - Domaine racine (`rgluxurycarwash.com`) : créez une **redirection** vers
     `https://www.rgluxurycarwash.com` (OVH → Redirection), ou un enregistrement
     A/ALIAS selon ce que Railway indique.
3. Patientez la propagation DNS (quelques minutes à quelques heures). HTTPS est
   automatique côté Railway.
> Pensez à mettre `NEXT_PUBLIC_SITE_URL` sur l'URL finale réellement utilisée.

## 7. Rappels automatiques (cron quotidien)
L'app expose `GET /api/cron/reminders?token=CRON_SECRET` (rappels de RDV J‑1 +
relances « nettoyez votre voiture »). Planifiez un appel quotidien, au choix :
- **cron-job.org** (gratuit) : nouvelle tâche, URL
  `https://www.rgluxurycarwash.com/api/cron/reminders?token=VOTRE_CRON_SECRET`,
  fréquence 1×/jour (ex. 8h).
- ou un service **Cron** Railway qui fait un `curl` de cette URL.

## 8. Vérifications post‑déploiement
- Ouvrir le site (accueil + vidéo), faire une réservation de test.
- `/(login)` admin avec `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- Vérifier les emails (une fois `BREVO_API_KEY` renseignée).

---

## Développement en local (désormais Postgres)
Le projet utilise PostgreSQL. Pour tester en local, créez une base Postgres
gratuite (ex. **Neon** — https://neon.tech), copiez son URL dans `.env`
(`DATABASE_URL=...`), puis :
```bash
npm run db:deploy   # applique les migrations
npm run db:seed     # catalogue + admin
npm run dev
```
(Un modèle de variables est fourni dans `.env.example`.)
