import type { Metadata } from "next";
import { FlagGame } from "@/components/game/FlagGame";
import { POOL_IDS } from "@/data";
import { parseGameConfig } from "@/lib/game/config";

export const metadata: Metadata = {
  title: "Flag mode",
  description: "We show a flag. Find the country on the globe or type its name.",
};

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function FlagPage({ searchParams }: PageProps) {
  const config = parseGameConfig("flag", await searchParams, POOL_IDS);
  return <FlagGame initialConfig={config} />;
}
