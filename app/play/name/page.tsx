import type { Metadata } from "next";
import { NameGame } from "@/components/game/NameGame";
import { POOL_IDS } from "@/data";
import { parseGameConfig } from "@/lib/game/config";

export const metadata: Metadata = {
  title: "Name mode",
  description: "The globe flies to a country. Type its name.",
};

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function NamePage({ searchParams }: PageProps) {
  const config = parseGameConfig("name", await searchParams, POOL_IDS);
  return <NameGame initialConfig={config} />;
}
