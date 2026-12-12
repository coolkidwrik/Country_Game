import { OutlineGame } from "@/components/game/OutlineGame";
import { POOL_IDS } from "@/data";
import { parseGameConfig } from "@/lib/game/config";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Outline mode",
  description: "Name the country from its shape alone.",
  path: "/play/outline",
});

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function OutlinePage({ searchParams }: PageProps) {
  const config = parseGameConfig("outline", await searchParams, POOL_IDS);
  return <OutlineGame initialConfig={config} />;
}
