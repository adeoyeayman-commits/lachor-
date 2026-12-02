import type { Product, Settings } from "./types";

/**
 * Paramètres utilisés tant que Supabase n'est pas configuré (et en secours).
 * Une fois la base en place, tout se modifie dans /admin/parametres.
 */
export const DEFAULT_SETTINGS: Settings = {
  brand_name: "LACHOR",
  slogan: "CONSISTENCY OVER EXCUSES",
  drop_label: "DROP 01",
  launch_date: "2026-12-11T00:00:00+01:00",
  orders_open: true,
  delivery_fee: 1000,
  delivery_info:
    "Livraison sous 24 à 72 h après confirmation par téléphone. Vous payez à la réception de votre commande.",
  brand_story:
    "LACHOR n’est pas simplement une marque de vêtements. C’est un état d’esprit. La discipline avant les excuses. La constance avant les résultats. Chaque pièce représente une mentalité.",
  history_text: "",
  hero_image_url: "",
  contact_phone: "",
  contact_whatsapp: "",
  contact_email: "",
  contact_address: "",
  instagram_url: "",
  tiktok_url: "",
};

export const DEFAULT_SIZES = ["S", "M", "L", "XL", "XXL"];

const NOIR = { name: "Noir", hex: "#000000", image: "/placeholders/tee-noir.svg" };
const BLANC = { name: "Blanc", hex: "#FFFFFF", image: "/placeholders/tee-blanc.svg" };
const VERT = { name: "Vert forêt", hex: "#0B3D2A", image: "/placeholders/tee-vert.svg" };

const PLACEHOLDER_DESCRIPTION =
  "Description provisoire. Remplacez ce texte par la description réelle du modèle (matière, coupe, impression, entretien) depuis l’administration.";

function demo(id: number, colors: (typeof NOIR)[]): Product {
  const n = String(id).padStart(2, "0");
  return {
    id: `00000000-0000-4000-8000-0000000000${n}`,
    slug: `modele-${n}`,
    name: `Modèle ${n}`,
    description: PLACEHOLDER_DESCRIPTION,
    price: 15000,
    images: colors.map((c) => c.image),
    colors,
    sizes: DEFAULT_SIZES,
    is_active: true,
    sort_order: id,
    variants: colors.flatMap((c) =>
      DEFAULT_SIZES.map((size, i) => ({ color: c.name, size, stock: (id + i) % 4 === 0 ? 0 : 10 })),
    ),
  };
}

/** Produits de démonstration affichés tant que Supabase n’est pas configuré (quelques tailles épuisées pour l’exemple) */
export const DEMO_PRODUCTS: Product[] = [
  demo(1, [NOIR, BLANC]),
  demo(2, [VERT, NOIR]),
  demo(3, [BLANC, VERT]),
  demo(4, [NOIR, BLANC, VERT]),
];
