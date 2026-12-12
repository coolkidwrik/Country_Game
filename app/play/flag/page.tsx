import { FlagGame } from "@/components/game/FlagGame";
import { POOL_IDS } from "@/data";
import { parseGameConfig } from "@/lib/game/config";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Flag mode",
  description: "We show a flag. Find the country on the globe or type its name.",
  path: "/play/flag",
});

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function FlagPage({ searchParams }: PageProps) {
  const config = parseGameConfig("flag", await searchParams, POOL_IDS);
  return <FlagGame initialConfig={config} />;
}
