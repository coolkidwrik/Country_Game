import Image from "next/image";
import { getFlagUrl } from "@/data";
import type { CountryId } from "@/lib/game/types";

type FlagImageProps = {
  id: CountryId;
  className?: string;
  /** Leave empty while the flag is the question, so the alt text doesn't give the answer away. */
  alt?: string;
  priority?: boolean;
};

/**
 * A country's flag. Flags are small SVGs that are already the right size, so they skip Next.js
 * image optimisation (`unoptimized`) and are served straight from public/flags.
 */
export function FlagImage({ id, className, alt = "", priority = false }: FlagImageProps) {
  const src = getFlagUrl(id);
  if (!src) return null;
  return (
    <Image
      src={src}
      alt={alt}
      width={640}
      height={480}
      unoptimized
      priority={priority}
      className={className}
      draggable={false}
    />
  );
}
