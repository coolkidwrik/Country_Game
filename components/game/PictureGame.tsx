"use client";

import { useEffect, useMemo, type ReactNode } from "react";
import type { GlobeFocus } from "@/components/globe/types";
import type { Country, CountryId, GameConfig } from "@/lib/game/types";
import { AnswerInput } from "./AnswerInput";
import { feedbackMessage, gameColors } from "./feedback";
import { GameScreen } from "./GameScreen";
import { useGame } from "./useGame";
import { useGlobeClicks, useTypedAnswers, type AlsoAccept } from "./useGuesses";

const E2E = process.env.NEXT_PUBLIC_E2E === "1";

export type PictureGameProps = {
  initialConfig: GameConfig;
  /** The countries this mode can ask about (those that have a picture). */
  countries: readonly Country[];
  title: string;
  description: string;
  /** HUD text for each way of answering. */
  verbs: { type: string; click: string };
  /** The picture for a country: its flag, its outline, ... It must not reveal the name. */
  renderPrompt: (id: CountryId) => ReactNode;
  /** Load the game's pictures up front, so the clock never runs while one is loading. */
  preload?: (ids: readonly CountryId[]) => void;
  /** Answers that also count as correct (look-alike flags). */
  alsoAccept?: AlsoAccept;
};

/**
 * Shared by every mode whose prompt is a picture (flag mode, outline mode). The "Answer by"
 * setting picks clicking the country on the globe or typing its name. Either way, the globe
 * then shows where the country is: after every round when typing, after a miss when clicking.
 */
export function PictureGame({
  initialConfig,
  countries,
  title,
  description,
  verbs,
  renderPrompt,
  preload,
  alsoAccept,
}: PictureGameProps) {
  const game = useGame(initialConfig, { countries });
  const { game: state, lastResult, guess, config } = game;
  // While a game is running, its own settings decide; on the setup screen, the form does.
  const typing = (state?.session.config.answer ?? config.answer) === "type";

  const clicks = useGlobeClicks(state, guess, alsoAccept);
  const typed = useTypedAnswers(state, guess, alsoAccept);

  const round = state?.status === "playing" || state?.status === "feedback" ? state.round : null;
  const targetId = round?.targetIds[0];

  const session = state?.session;
  useEffect(() => {
    if (session && preload) preload(session.rounds.flat());
  }, [session, preload]);

  const focus = useMemo<GlobeFocus | null>(() => {
    if (!lastResult) return null;
    if (typing || lastResult.outcome !== "correct") return { id: lastResult.targetIds[0]! };
    return null;
  }, [lastResult, typing]);

  const countryColors = useMemo(() => gameColors(state), [state]);
  const describeWrong = (name: string) => (typing ? `Not ${name}` : `That's ${name}`);

  return (
    <GameScreen
      game={game}
      title={title}
      description={description}
      hud={{
        verb: typing ? verbs.type : verbs.click,
        prompt: targetId ? renderPrompt(targetId) : undefined,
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
