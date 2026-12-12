"use client";

import type { ReactNode } from "react";
import type { InteractiveGlobeProps } from "@/components/globe/types";
import { summarize } from "@/lib/game/reducer";
import { randomSeed } from "@/lib/game/rng";
import { BackToModes } from "@/components/layout/BackToModes";
import { useStageGlobe } from "@/components/stage/GlobeStage";
import { GameHud } from "./GameHud";
import { GameSetup } from "./GameSetup";
import { GameSummary } from "./GameSummary";
import { WebGLUnavailable } from "./WebGLUnavailable";
import type { UseGame } from "./useGame";

/** Where the camera points when a mode opens. */
const GAME_VIEW = { lat: 20, lng: 10 };

type GameScreenProps = {
  game: UseGame;
  title: string;
  description: string;
  /** HUD text while playing. */
  hud: { verb: string; prompt?: ReactNode; testTargetId?: string };
  /** Mode-specific globe props: colours, click handling, camera focus. */
  globe: Pick<
    InteractiveGlobeProps,
    "countryColors" | "onCountryClick" | "interactive" | "focus" | "hiddenBorders" | "ariaLabel"
  >;
  feedback: string;
  /** Extra controls under the feedback message while playing (e.g. name mode's text box). */
  controls?: ReactNode;
};

/**
 * The layout every mode shares: the globe behind everything, the setup form, the HUD, the
 * feedback message and the end-of-game summary. Modes pass in what differs.
 */
export function GameScreen({
  game,
  title,
  description,
  hud,
  globe,
  feedback,
  controls,
}: GameScreenProps) {
  const { config, setConfig, error, status, now, score, start, startNew, skip, backToSetup } = game;
  const state = game.game;
  const inRound = state?.status === "playing" || state?.status === "feedback";

  useStageGlobe({
    ...globe,
    view: GAME_VIEW,
    interactive: status === "playing" && globe.interactive !== false,
    showBorders: config.rules.borders,
    autoRotate: status === "setup",
    fallback: <WebGLUnavailable />,
  });

  return (
    <main className="pointer-events-none relative h-dvh w-full overflow-hidden text-white">
      {(status === "setup" || status === "finished") && <BackToModes />}

      {status === "setup" && (
        <div className="pointer-events-auto absolute inset-0 flex flex-col items-center overflow-y-auto bg-black/40 px-3 pt-20 pb-6 sm:p-4 sm:pt-20">
          <div className="w-full max-w-2xl space-y-3">
            <GameSetup
              title={title}
              description={description}
              config={config}
              countRounds={game.countRounds}
              onChange={setConfig}
              onStart={startNew}
            />
            {error && (
              <p role="alert" className="rounded-lg bg-red-950 px-3 py-2 text-sm text-red-200">
                {error}
              </p>
            )}
          </div>
        </div>
      )}

      {inRound && (
        <GameHud
          verb={hud.verb}
          prompt={hud.prompt}
          testTargetId={hud.testTargetId}
          roundNumber={state.round.index + 1}
          totalRounds={state.session.rounds.length}
          score={score}
          elapsedMs={now - state.round.startedAt}
          wrongGuesses={state.round.wrongGuesses.length}
          rules={state.session.config.rules}
          canAct={state.status === "playing"}
          onSkip={skip}
          onQuit={backToSetup}
        />
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-6 flex flex-col items-center gap-3 px-4">
        <div role="status" aria-live="polite" data-testid="feedback">
          {feedback && (
            <p className="rounded-xl bg-black/70 px-4 py-2 text-center text-lg font-semibold backdrop-blur">
              {feedback}
              {state?.status === "feedback" && (
                <span className="ml-3 text-xs font-normal text-neutral-400">Enter to continue</span>
              )}
            </p>
          )}
        </div>
        {inRound && controls && (
          <div className="pointer-events-auto w-full max-w-md">{controls}</div>
        )}
      </div>

      {state?.status === "finished" && (
        <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-black/30 p-4">
          <GameSummary
            summary={summarize(state.session, state.results)}
            results={state.results}
            onPlayAgain={() => start(randomSeed())}
            onReplay={() => start(state.session.config.seed)}
            onChangeSettings={backToSetup}
          />
        </div>
      )}
    </main>
  );
}
