import type { ReactNode } from "react";
import { currentPointProgress, pointsAvailable } from "@/lib/game/scoring";
import type { GameRules } from "@/lib/game/types";

type GameHudProps = {
  /** Small line above the prompt, e.g. "Find". */
  verb: string;
  /** The prompt: a country name, a flag, ... Name mode leaves it out (the answer is hidden). */
  prompt?: ReactNode;
  /** Rendered as a data attribute for end-to-end tests. Only pass it when it can be public. */
  testTargetId?: string;
  roundNumber: number;
  totalRounds: number;
  score: number;
  elapsedMs: number;
  wrongGuesses: number;
  rules: GameRules;
  canAct: boolean;
  onSkip: () => void;
  onQuit: () => void;
};

/** Points left as pips; the current pip drains over each 5-second interval. */
function PointsMeter({ points, progress, max }: { points: number; progress: number; max: number }) {
  return (
    <div
      className="flex gap-1"
      role="meter"
      aria-label="Points available"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={points}
    >
      {Array.from({ length: max }, (_, i) => {
        const fill = i < points - 1 ? 1 : i === points - 1 ? progress : 0;
        return (
          <span key={i} className="h-2 w-8 overflow-hidden rounded-full bg-white/15">
            <span className="block h-full bg-sky-400" style={{ width: `${fill * 100}%` }} />
          </span>
        );
      })}
    </div>
  );
}

export function GameHud({
  verb,
  prompt,
  testTargetId,
  roundNumber,
  totalRounds,
  score,
  elapsedMs,
  wrongGuesses,
  rules,
  canAct,
  onSkip,
  onQuit,
}: GameHudProps) {
  const points = canAct ? pointsAvailable(elapsedMs, wrongGuesses, rules) : 0;
  const triesLeft = Math.max(0, rules.maxWrongGuesses - wrongGuesses);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-3 p-4">
      <div className="flex w-full max-w-3xl items-center justify-between text-sm text-neutral-300">
        <span>
          Round <span className="font-semibold text-white">{roundNumber}</span> / {totalRounds}
        </span>
        <span>
          Score{" "}
          <span className="font-semibold text-white" data-testid="score">
            {score}
          </span>
        </span>
      </div>

      <div
        className="rounded-2xl bg-black/60 px-6 py-3 text-center backdrop-blur"
        data-testid="prompt"
        data-country-id={testTargetId}
      >
        {prompt ? (
          <>
            <p className="text-xs tracking-widest text-neutral-400 uppercase">{verb}</p>
            {typeof prompt === "string" ? (
              <p className="text-2xl font-bold sm:text-3xl">{prompt}</p>
            ) : (
              <div className="mt-2 flex justify-center">{prompt}</div>
            )}
          </>
        ) : (
          <p className="text-lg font-semibold sm:text-xl">{verb}</p>
        )}
        <div className="mt-2 flex items-center justify-center gap-4">
          <PointsMeter
            points={points}
            progress={currentPointProgress(elapsedMs, rules)}
            max={rules.maxPoints}
          />
          <span className="text-xs text-neutral-300" aria-label={`${triesLeft} tries left`}>
            {Array.from({ length: rules.maxWrongGuesses }, (_, i) => (
              <span key={i} aria-hidden className={i < triesLeft ? "text-white" : "text-white/20"}>
                ●
              </span>
            ))}
          </span>
        </div>
      </div>

      <div className="pointer-events-auto flex gap-2">
        <button
          type="button"
          onClick={onSkip}
          disabled={!canAct}
          className="rounded-lg border border-neutral-600 bg-black/60 px-3 py-1 text-sm hover:border-neutral-400 disabled:opacity-40"
        >
          Skip
        </button>
        <button
          type="button"
          onClick={onQuit}
          className="rounded-lg border border-neutral-600 bg-black/60 px-3 py-1 text-sm hover:border-neutral-400"
        >
          Quit
        </button>
      </div>
    </div>
  );
}
