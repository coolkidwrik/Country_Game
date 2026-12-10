import { getOutlinePath, OUTLINE_SIZE } from "@/data/outlines";
import type { CountryId } from "@/lib/game/types";

type CountryOutlineProps = { id: CountryId; className?: string };

/**
 * A country's shape on its own, drawn from a pre-built SVG path. Holes (Lesotho inside South
 * Africa, San Marino inside Italy) are cut out with the even-odd fill rule.
 */
export function CountryOutline({ id, className }: CountryOutlineProps) {
  const path = getOutlinePath(id);
  if (!path) return null;
  return (
    <svg
      viewBox={`0 0 ${OUTLINE_SIZE} ${OUTLINE_SIZE}`}
      role="img"
      aria-label="The outline of the country to identify"
      className={className}
    >
      <path d={path} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
