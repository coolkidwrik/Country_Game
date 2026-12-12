import { FindGame } from "@/components/game/FindGame";
import { POOL_IDS } from "@/data";
import { parseGameConfig } from "@/lib/game/config";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Find mode",
  description: "We name a country, you click it on the globe.",
  path: "/play/find",
});

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function FindPage({ searchParams }: PageProps) {
  const config = parseGameConfig("find", await searchParams, POOL_IDS);
  return <FindGame initialConfig={config} />;
}
