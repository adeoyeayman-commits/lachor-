import Image from "next/image";
import { cn } from "@/lib/format";

type Props = {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
};

/** Photo produit en remplissage (le parent doit être en position relative avec un ratio) */
export function ProductImage({ src, alt, sizes, priority, className }: Props) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      // Les visuels provisoires sont des SVG : servis tels quels
      unoptimized={src.endsWith(".svg")}
      className={cn("object-cover", className)}
    />
  );
}
