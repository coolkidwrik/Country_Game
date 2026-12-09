"use client";

import { COUNTRIES, getFlagUrl, hasFlag, haveSameFlag } from "@/data";
import type { CountryId, GameConfig } from "@/lib/game/types";
import { FlagImage } from "./FlagImage";
import { PictureGame } from "./PictureGame";

/** Northern Cyprus and Somaliland have no flag in flag-icons, so they're left out here. */
const FLAG_COUNTRIES = COUNTRIES.filter((c) => hasFlag(c.id));

function preloadFlags(ids: readonly CountryId[]) {
  for (const id of ids) {
    const url = getFlagUrl(id);
    if (url) new window.Image().src = url;
  }
}

const renderFlag = (id: CountryId) => (
  <FlagImage
    key={id}
    id={id}
    alt="The flag to identify"
    priority
    className="h-24 w-32 rounded-md object-cover ring-1 ring-white/20 sm:h-28 sm:w-37.5"
  />
);

/**
 * Flag mode: we show a flag and you click the country or type its name. Look-alike flags
 * (Chad/Romania, Indonesia/Monaco) accept either country.
 */
export function FlagGame({ initialConfig }: { initialConfig: GameConfig }) {
  return (
    <PictureGame
      initialConfig={initialConfig}
      countries={FLAG_COUNTRIES}
      title="Flag mode"
      description="We show a flag. Click the country on the globe or type its name, depending on the setting below. Up to 5 points each: you lose one every 5 seconds and one per wrong answer, and three wrong answers end the round."
      verbs={{ type: "Name the country with this flag", click: "Find the country with this flag" }}
      renderPrompt={renderFlag}
      preload={preloadFlags}
      alsoAccept={haveSameFlag}
    />
  );
}
