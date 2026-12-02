/** Rejoué à chaque changement de page : entrée en douceur avec un léger mouvement 3D */
export default function ShopTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
