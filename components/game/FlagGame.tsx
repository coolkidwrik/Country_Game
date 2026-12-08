"use client";

import { useEffect, useMemo } from "react";
import type { GlobeFocus } from "@/components/globe/types";
import { COUNTRIES, getFlagUrl, hasFlag, haveSameFlag } from "@/data";
import type { GameConfig } from "@/lib/game/types";
import { AnswerInput } from "./AnswerInput";
import { feedbackMessage, gameColors } from "./feedback";
import { FlagImage } from "./FlagImage";
import { GameScreen } from "./GameScreen";
import { useGame } from "./useGame";
import { useGlobeClicks, useTypedAnswers } from "./useGuesses";

const E2E = process.env.NEXT_PUBLIC_E2E === "1";
/** Northern Cyprus and Somaliland have no flag in flag-icons, so they're left out here. */
const FLAG_COUNTRIES = COUNTRIES.filter((c) => hasFlag(c.id));

/**
 * Flag mode: we show a flag and you either click the country on the globe or type its name
 * (the "Answer by" setting). Look-alike flags (Chad/Romania, Indonesia/Monaco) accept either.
 */
export function FlagGame({ initialConfig }: { initialConfig: GameConfig }) {
  const game = useGame(initialConfig, FLAG_COUNTRIES);
  const { game: state, lastResult, guess, config } = game;
  // While a game is running, its own settings decide; on the setup screen, the form does.
  const typing = (state?.session.config.answer ?? config.answer) === "type";

  const clicks = useGlobeClicks(state, guess, haveSameFlag);
  const typed = useTypedAnswers(state, guess, haveSameFlag);

  const round = state?.status === "playing" || state?.status === "feedback" ? state.round : null;
  const targetId = round?.targetId;

  // Load every flag of the game up front, so the clock never runs while a flag is loading.
  const session = state?.session;
  useEffect(() => {
    if (!session) return;
    for (const id of session.targets) {
      const url = getFlagUrl(id);
      if (url) new window.Image().src = url;
    }
  }, [session]);

  // Afterwards, show where the country is: always when typing, or after a miss when clicking.
  const focus = useMemo<GlobeFocus | null>(() => {
    if (!lastResult) return null;
    if (typing || lastResult.outcome !== "correct") return { id: lastResult.targetId };
    return null;
  }, [lastResult, typing]);

  const countryColors = useMemo(() => gameColors(state), [state]);
  const describeWrong = (name: string) => (typing ? `Not ${name}` : `That's ${name}`);

  return (
    <GameScreen
      game={game}
      title="Flag mode"
      description="We show a flag. Click the country on the globe or type its name, depending on the setting below. Up to 5 points each: you lose one every 5 seconds and one per wrong answer, and three wrong answers end the round."
      hud={{
        verb: typing ? "Name the country with this flag" : "Find the country with this flag",
        prompt: targetId ? (
          <FlagImage
            key={targetId}
            id={targetId}
            alt="The flag to identify"
            priority
            className="h-24 w-32 rounded-md object-cover ring-1 ring-white/20 sm:h-28 sm:w-[150px]"
          />
        ) : undefined,
        testTargetId: E2E ? targetId : undefined,
      }}
      globe={{
        countryColors,
        interactive: !typing,
        onCountryClick: typing ? undefined : clicks.onCountryClick,
        focus,
        ariaLabel: typing
          ? "Globe. Drag to rotate, scroll or pinch to zoom."
          : "Globe. Drag to rotate, scroll or pinch to zoom, click a country to answer.",
      }}
      feedback={(typing && typed.note) || feedbackMessage(state, clicks.nameOf, describeWrong)}
      controls={
        typing ? (
          <AnswerInput
            roundKey={round?.index ?? -1}
            disabled={state?.status !== "playing"}
            onSubmit={typed.submit}
            onType={typed.clearNote}
          />
        ) : undefined
      }
    />
  );
}
