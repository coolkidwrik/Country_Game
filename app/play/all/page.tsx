import type { Metadata } from "next";
import { NameAllGame } from "@/components/game/NameAllGame";
import { POOL_IDS } from "@/data";
import { parseGameConfig } from "@/lib/game/config";

export const metadata: Metadata = {
  title: "Name them all",
  description: "Name every country in a region, against the clock.",
};

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function NameAllPage({ searchParams }: PageProps) {
  const config = parseGameConfig("all", await searchParams, POOL_IDS);
  return <NameAllGame initialConfig={config} />;
}
