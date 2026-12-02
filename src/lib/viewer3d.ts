/**
 * Visionneuse 3D de la fiche produit.
 * Images : /public/products/<modèle>/3d/ — T-shirt détouré (fond transparent),
 * devant et dos cadrés à l'identique (900 × 900, T-shirt centré, 800 px de large),
 * et le contour du T-shirt (JSON), qui sert à construire la tranche en relief.
 * Pour un nouveau produit : déposez ses fichiers et ajoutez une ligne ici,
 * avec l'adresse (slug) du produit.
 */
export type Viewer3DConfig = {
  front: string;
  back: string;
  /** Contour devant / dos (coordonnées normalisées), pour l'épaisseur */
  contour: string;
  /** Couleur de la tranche (épaisseur du tissu) */
  edge: string;
  /** Fond de scène : clair pour un T-shirt foncé, vert profond pour un T-shirt clair */
  stage: "light" | "dark";
};

const DIR = "/products/consistency-tee/3d";

export const VIEWERS_3D: Record<string, Viewer3DConfig> = {
  "consistency-tee-black": {
    front: `${DIR}/noir-devant.webp`,
    back: `${DIR}/noir-dos.webp`,
    contour: `${DIR}/noir-contour.json`,
    edge: "#1c1c1c",
    stage: "light",
  },
  "consistency-tee-white": {
    front: `${DIR}/blanc-devant.webp`,
    back: `${DIR}/blanc-dos.webp`,
    contour: `${DIR}/blanc-contour.json`,
    edge: "#e2e2dc",
    stage: "dark",
  },
};

export function viewer3DFor(slug: string): Viewer3DConfig | null {
  return VIEWERS_3D[slug] ?? null;
}
