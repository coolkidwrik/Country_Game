"use client";

import { useState } from "react";
import { getCountry } from "@/data";
import type { GameSummary as Summary, RoundResult } from "@/lib/game/reducer";
import { FlagImage } from "./FlagImage";
import { formatSeconds, OUTCOME_LABELS } from "./format";

type GameSummaryProps = {
  summary: Summary;
  results: readonly RoundResult[];
  onPlayAgain: () => void;
  onReplay: () => void;
  onChangeSettings: () => void;
};

export function GameSummary({
  summary,
  results,
  onPlayAgain,
  onReplay,
  onChangeSettings,
}: GameSummaryProps) {
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2_000);
    } catch {
      // Clipboard can be blocked (permissions, insecure context); the URL bar still has the link.
    }
  };

  return (
    <section
      aria-labelledby="summary-heading"
      className="flex max-h-[85dvh] w-full max-w-xl flex-col gap-5 rounded-2xl border border-neutral-800 bg-neutral-950/90 p-6 shadow-2xl backdrop-blur"
    >
      <header className="text-center">
        <h2 id="summary-heading" className="text-sm tracking-widest text-neutral-400 uppercase">
          Game over
        </h2>
        <p className="mt-1 text-5xl font-bold" data-testid="final-score">
          {summary.score}
          <span className="text-2xl text-neutral-400"> / {summary.maxScore}</span>
        </p>
        <p className="mt-2 text-sm text-neutral-300">
          {summary.correct} of {summary.rounds} found · {Math.round(summary.accuracy * 100)}% ·{" "}
          {formatSeconds(summary.totalTimeMs)} total
        </p>
      </header>

      <div className="min-h-0 overflow-y-auto rounded-lg border border-neutral-800">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Results for each round</caption>
          <thead className="sticky top-0 bg-neutral-900 text-xs text-neutral-400 uppercase">
            <tr>
              <th scope="col" className="px-3 py-2">
                Country
              </th>
              <th scope="col" className="px-3 py-2">
                Result
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                Time
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                Points
              </th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={`${r.targetIds.join("+")}-${i}`} className="border-t border-neutral-800">
                <td className="px-3 py-2">
                  {r.targetIds.map((id) => (
                    <span key={id} className="flex items-center gap-2">
                      <FlagImage id={id} className="h-[15px] w-5 shrink-0 rounded-[2px]" />
                      <span
                        className={
                          r.targetIds.length > 1 && !r.found.includes(id)
                            ? "text-neutral-400"
                            : undefined
                        }
                      >
                        {getCountry(id)?.name ?? id}
                      </span>
                    </span>
                  ))}
                </td>
                <td className="px-3 py-2">
                  <span
                    aria-hidden
                    className={r.outcome === "correct" ? "text-correct" : "text-wrong"}
                  >
                    {r.outcome === "correct" ? "✓ " : "✗ "}
                  </span>
                  {OUTCOME_LABELS[r.outcome]}
                  {r.targetIds.length > 1 && r.outcome !== "correct" && (
                    <span className="text-neutral-500">
                      {" "}
                      ({r.found.length} of {r.targetIds.length} found)
                    </span>
                  )}
                  {r.wrongGuesses.length > 0 && (
                    <span className="text-neutral-500"> ({r.wrongGuesses.length} wrong)</span>
                  )}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{formatSeconds(r.elapsedMs)}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{r.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={onPlayAgain}
          className="rounded-xl bg-sky-500 px-5 py-2 font-semibold text-black hover:bg-sky-400"
        >
          Play again
        </button>
        <button
          type="button"
          onClick={onReplay}
          className="rounded-xl border border-neutral-600 px-4 py-2 hover:border-neutral-400"
        >
          Same countries
        </button>
        <button
          type="button"
          onClick={copyLink}
          className="rounded-xl border border-neutral-600 px-4 py-2 hover:border-neutral-400"
        >
          {copied ? "Link copied" : "Copy challenge link"}
        </button>
        <button
          type="button"
          onClick={onChangeSettings}
          className="rounded-xl px-4 py-2 text-neutral-300 underline-offset-2 hover:underline"
        >
          Change settings
        </button>
      </div>
    </section>
  );
}
