/**
 * Looks du défilé (page d'accueil).
 * Images : /public/looks/ (PNG/WebP détourés, fond transparent, mannequin en pied).
 * Pour ajouter un look : déposez l'image dans /public/looks/ et ajoutez une ligne ici,
 * avec l'adresse (slug) du produit porté.
 */
export type LookConfig = {
  image: string;
  productSlug: string;
  view: "Devant" | "Dos";
  alt: string;
};

export const LOOKS: LookConfig[] = [
  { image: "/looks/look-01.webp", productSlug: "consistency-tee-black", view: "Devant", alt: "Mannequin portant le Consistency Tee Black, vu de face" },
  { image: "/looks/look-02.webp", productSlug: "consistency-tee-white", view: "Devant", alt: "Mannequin portant le Consistency Tee White, vu de face" },
  { image: "/looks/look-03.webp", productSlug: "consistency-tee-black", view: "Dos", alt: "Mannequin portant le Consistency Tee Black, vu de dos" },
  { image: "/looks/look-04.webp", productSlug: "consistency-tee-white", view: "Dos", alt: "Mannequin portant le Consistency Tee White, vu de dos" },
  { image: "/looks/look-05.webp", productSlug: "consistency-tee-black", view: "Devant", alt: "Mannequin portant le Consistency Tee Black, vu de face" },
  { image: "/looks/look-06.webp", productSlug: "consistency-tee-white", view: "Devant", alt: "Mannequin portant le Consistency Tee White, vu de face" },
];
