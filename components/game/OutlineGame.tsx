"use client";

import { COUNTRIES } from "@/data";
import { hasOutline } from "@/data/outlines";
import type { CountryId, GameConfig } from "@/lib/game/types";
import { CountryOutline } from "./CountryOutline";
import { PictureGame } from "./PictureGame";

/** Vatican City and scattered atoll nations have no usable outline, so they're left out here. */
const OUTLINE_COUNTRIES = COUNTRIES.filter((c) => hasOutline(c.id));

const renderOutline = (id: CountryId) => (
  <CountryOutline id={id} className="size-36 text-neutral-100 sm:size-44" />
);

/** Outline mode: we show a country's shape on its own and you name it (or find it). */
export function OutlineGame({ initialConfig }: { initialConfig: GameConfig }) {
  return (
    <PictureGame
      initialConfig={initialConfig}
      countries={OUTLINE_COUNTRIES}
      title="Outline mode"
      description="We show a country's shape on its own, scaled to fill the box. Type its name, or click it on the globe, depending on the setting below. Up to 5 points each: you lose one every 5 seconds and one per wrong answer, and three wrong answers end the round."
      verbs={{
        type: "Name the country with this shape",
        click: "Find the country with this shape",
      }}
      renderPrompt={renderOutline}
    />
  );
}
