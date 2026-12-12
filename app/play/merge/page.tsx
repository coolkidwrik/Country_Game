import { MergeGame } from "@/components/game/MergeGame";
import { POOL_IDS } from "@/data";
import { parseGameConfig } from "@/lib/game/config";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Spot the merge",
  description: "Two neighbouring countries have been fused into one shape. Name both.",
  path: "/play/merge",
});

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function MergePage({ searchParams }: PageProps) {
  const config = parseGameConfig("merge", await searchParams, POOL_IDS);
  return <MergeGame initialConfig={config} />;
}
