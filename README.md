# LACHOR — Boutique en ligne officielle

**CONSISTENCY OVER EXCUSES.**
Mise en ligne du Consistency Tee

Site e-commerce de la marque LACHOR : boutique, panier, commande avec **paiement à la livraison**, et espace administrateur (produits, stocks, commandes, paramètres).

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4**
- **Supabase** : base de données Postgres, authentification admin, stockage des photos

---

## 1. Structure des fichiers

```
lachor/
├── supabase/
│   ├── schema.sql          ← tables, sécurité (RLS), fonctions de commande, stockage photos
│   └── seed.sql            ← 4 produits PROVISOIRES pour voir le site rempli
├── public/
│   ├── brand/logo.svg      ← logo provisoire (à remplacer)
│   ├── placeholders/       ← visuels T-shirts provisoires
│   ├── icon.svg            ← favicon
│   └── og.png              ← image de partage (WhatsApp, Facebook…)
├── src/
│   ├── app/
│   │   ├── (shop)/                     ← pages publiques
│   │   │   ├── page.tsx                  Accueil (bannière, Notre histoire, Drop 01)
│   │   │   ├── produits/                 Défilé des looks + catalogue filtrable
│   │   │   ├── contact/                  Formulaire (messages dans l'admin)
│   │   │   ├── produit/[slug]/           Page produit
│   │   │   ├── a-propos/                 À propos
│   │   │   ├── panier/                   Panier
│   │   │   └── commande/                 Formulaire + page de confirmation
│   │   ├── admin/
│   │   │   ├── login/                    Connexion
│   │   │   └── (panel)/                  Tableau de bord, commandes, produits, paramètres
│   │   ├── layout.tsx, globals.css       Polices, couleurs, styles
│   │   ├── sitemap.ts, robots.ts         SEO
│   ├── actions/
│   │   ├── order.ts        ← enregistrement des commandes (serveur)
│   │   └── admin.ts        ← actions de l'administration (serveur)
│   ├── components/         ← boutique, panier, admin, logo
│   ├── lib/                ← données, validation, formats, clients Supabase
│   └── middleware.ts       ← protection de /admin
├── .env.example
└── package.json
```

---

## 2. Installation (sur votre ordinateur)

Prérequis : **Node.js 20 ou plus récent** (https://nodejs.org).

```bash
cd lachor
npm install
cp .env.example .env.local      # sous Windows : copy .env.example .env.local
npm run dev
```

Ouvrez http://localhost:3000.

> Sans Supabase configuré, le site s'affiche avec les produits provisoires (mode démonstration) mais **ne peut pas enregistrer de commande**. C'est normal : configurez Supabase (étape 3).

Avant la mise en ligne, vérifiez que tout compile :

```bash
npm run build
```

---

## 3. Configuration de Supabase

1. Créez un compte sur https://supabase.com puis **New project**. Choisissez une région proche (ex. *West EU*), notez le mot de passe de la base.
2. **Créer les tables** : menu **SQL Editor** → **New query** → collez tout le contenu de `supabase/schema.sql` → **Run**.
3. **Produits provisoires** (facultatif) : nouvelle requête → collez `supabase/seed.sql` → **Run**.
4. **Récupérer les clés** : **Project Settings** → **API** :
   - *Project URL* → `NEXT_PUBLIC_SUPABASE_URL`
   - clé *anon / public* → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. **Secret serveur des commandes** : générez 64 caractères aléatoires (`openssl rand -hex 32`), mettez-les dans `ORDER_SERVER_SECRET`, puis enregistrez la **même valeur** dans la base (SQL Editor) :
   ```sql
   insert into private.config (key, value) values ('server_secret', 'VOTRE_SECRET')
   on conflict (key) do update set value = excluded.value;
   ```
6. Collez les valeurs dans `.env.local`, puis relancez `npm run dev`.
7. **Fermer les inscriptions publiques** : **Authentication** → **Sign In / Providers** → désactivez *Allow new users to sign up*. Seuls les comptes que vous créez vous-même existeront.

> ⚠️ `ORDER_SERVER_SECRET` ne doit jamais être publié ni préfixé par `NEXT_PUBLIC_`. Le site n'utilise pas la clé `service_role` de Supabase.

### Ce que fait `schema.sql`

| Élément | Rôle |
|---|---|
| `products`, `product_variants` | Modèles et stock par **couleur × taille** |
| `orders`, `order_items`, `order_status_history` | Commandes, lignes, historique des statuts |
| `settings` | Slogan, contact, frais de livraison, date de lancement… |
| `admin_users` | Liste des comptes autorisés à l'administration |
| `place_order_secure()` / `get_order_by_token()` | Points d'entrée du serveur Next.js, refusés sans le secret serveur |
| `place_order()` | Enregistre une commande : **relit les prix en base**, vérifie et réserve le stock, génère le numéro (ex. `LCH-261211-7KQ2M`) |
| `admin_set_order_status()` | Change un statut ; une annulation **remet les articles en stock** |
| RLS (Row Level Security) | Le public ne lit que les produits actifs ; seuls les administrateurs voient les commandes |
| Bucket `product-images` | Photos produits (lecture publique, envoi réservé aux admins) |

---

## 4. Créer votre compte administrateur

1. Supabase → **Authentication** → **Users** → **Add user** → **Create new user**
   - votre e-mail et un mot de passe solide (12 caractères ou plus)
   - cochez **Auto Confirm User**
2. **SQL Editor** → nouvelle requête (remplacez l'e-mail) :

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'votre-email@exemple.com';
```

3. Allez sur `/admin` → connectez-vous.

Les mots de passe sont stockés **hachés** par Supabase Auth ; ils n'apparaissent nulle part dans le code ni dans les tables du site.

Pour ajouter un autre administrateur : répétez les étapes 1 et 2 avec son e-mail.
Pour retirer un accès : `delete from public.admin_users where user_id = (select id from auth.users where email = '…');`

---

## 5. Utiliser l'administration (`/admin`)

- **Tableau de bord** : total des commandes, en attente, confirmées, expédiées, livrées, chiffre d'affaires des commandes livrées, stocks faibles.
- **Commandes** : liste, filtre par statut, recherche (numéro, nom, téléphone), fiche détaillée avec coordonnées, lien d'appel et WhatsApp, produits, changement de statut avec note, annulation, historique.
- **Produits** : ajouter, modifier, supprimer ; photos (envoi direct, réordonnables, la 1re est la principale) ; prix ; couleurs (avec photo associée) ; tailles ; tableau de stock couleur × taille ; visible/masqué.
- **Messages** : demandes envoyées depuis la page Contact (à traiter / traités).
- **Paramètres** : nom, slogan, texte « Notre histoire » (accueil), texte de marque (À propos), nom du drop, date de lancement, ouverture des commandes, photo d'accueil, frais et infos de livraison, téléphone, WhatsApp, e-mail, adresse, Instagram, TikTok.

**Cycle d'une commande** : *En attente* (le client vient de commander) → *Confirmée* (vous l'avez appelé) → *Expédiée* → *Livrée* (encaissée, comptée dans le chiffre d'affaires). *Annulée* remet le stock en vente et est définitive.

---

## 6. Mettre le site en ligne

**Netlify (configuration actuelle)** : projet `lachor` → https://lachor.netlify.app. Les variables d'environnement sont déjà configurées. Reliez le dépôt GitHub : Netlify → projet *lachor* → **Project configuration → Build & deploy → Link repository**. Chaque envoi sur GitHub redéploie le site (le fichier `netlify.toml` est fourni).

**Alternative : Vercel**

1. Créez un dépôt GitHub et envoyez-y le dossier `lachor` (sans `.env.local` — il est déjà ignoré).
2. Sur https://vercel.com : **Add New → Project** → importez le dépôt.
3. Dans **Environment Variables**, ajoutez les 4 variables de `.env.example` :
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ORDER_SERVER_SECRET`
   - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (notifications de commande, voir `.env.example`)
   - `NEXT_PUBLIC_SITE_URL` = l'adresse finale, ex. `https://lachor.com`
4. **Deploy**.
5. Nom de domaine : Vercel → **Settings → Domains** → ajoutez votre domaine et suivez les instructions DNS.
6. Supabase → **Authentication → URL Configuration** → *Site URL* = votre adresse finale.

Après chaque modification du code poussée sur GitHub, Vercel redéploie automatiquement. Les changements faits dans l'administration (produits, paramètres) apparaissent sur le site en moins d'une minute, sans redéploiement.

---

## 7. À remplacer par vos éléments

| Élément | Où | Comment |
|---|---|---|
| **Logo** | `src/components/brand/Emblem.tsx` (emblème vectoriel) et `Lockup.tsx` (emblème + LACHOR + BÉNIN) | Déjà en place à partir du logo officiel |
| **Photo d'accueil** | Admin → Paramètres → Photo d'accueil | Photo éditoriale paysage, 2400 px de large minimum |
| **Produits provisoires** (Modèle 01 à 04) | Admin → Produits | Modifiez-les ou supprimez-les et créez vos vrais modèles (noms, descriptions, photos carrées, couleurs, stocks) |
| **Frais de livraison** | Admin → Paramètres | **1 000 FCFA est une valeur provisoire** |
| **Texte de livraison** | Admin → Paramètres | Zones, délais réels |
| **Téléphone, WhatsApp, e-mail, adresse** | Admin → Paramètres | Vides par défaut : non affichés tant qu'ils ne sont pas remplis |
| **Instagram, TikTok** | Admin → Paramètres | Les icônes apparaissent dans le pied de page dès que les liens sont saisis |
| **Image de partage** | `public/og.png` (1200 × 630) | Optionnel |
| **Favicon** | `public/icon.svg` | Optionnel |

Les quatre valeurs « À propos » (Discipline, Constance, Détermination, Confiance) sont dans `src/app/(shop)/a-propos/page.tsx`.

---

## 8. Sécurité et fiabilité

- **Prix vérifiés côté serveur** : le navigateur n'envoie que produit / couleur / taille / quantité ; la base recalcule tout.
- **Stock réservé de façon atomique** : deux clients ne peuvent pas acheter la dernière pièce en même temps.
- **Validation** des formulaires dans le navigateur **et** sur le serveur (Zod + contrôles SQL).
- **Anti-abus** : champ piège anti-robots, 5 tentatives / 10 min par adresse IP, 3 commandes en attente max par numéro de téléphone sur 24 h.
- **Page de confirmation** accessible uniquement via un jeton secret (le numéro de commande seul ne suffit pas).
- **Administration** : middleware + vérification du rôle dans chaque page et action + règles RLS dans la base.
- En-têtes de sécurité HTTP, `/admin`, `/panier` et `/commande` exclus des moteurs de recherche.

## 9. SEO

Titres et descriptions par page, Open Graph (aperçus WhatsApp / réseaux sociaux), `sitemap.xml`, `robots.txt`, données structurées Google pour chaque produit, `lang="fr"`.

## 10. Avant le DROP 01

- [ ] Remplacer logo, photo d'accueil et produits provisoires
- [ ] Renseigner contact, WhatsApp, Instagram, TikTok, frais de livraison
- [ ] Passer une commande test de bout en bout, puis l'annuler (vérifie aussi la remise en stock)
- [ ] Tester sur un iPhone et un Android
- [ ] Option : décocher « Commandes ouvertes » jusqu'au 11.12.2026 pour présenter la collection sans accepter de commandes

## Notifications de commande

À chaque commande (et à chaque message de contact), une notification est envoyée aux appareils
des administrateurs. Pour activer un appareil : **Admin → Tableau de bord → « Activer les notifications »**.

- **Android / ordinateur** : directement depuis Chrome, Edge ou Firefox.
- **iPhone (iOS 16.4+)** : dans Safari, Partager → « Sur l’écran d’accueil », ouvrez « LACHOR Admin »
  depuis l’écran d’accueil, connectez-vous, puis activez.

Les appareils sont enregistrés dans la table `push_subscriptions` ; un appareil désinstallé est retiré automatiquement.
