"use client";

import { useId, useMemo } from "react";
import { POOLS } from "@/data";
import { ANSWER_LABELS, GAME_MODES } from "@/lib/game/modes";
import { ROUND_OPTIONS } from "@/lib/game/config";
import { INCLUSION_LABELS, poolKindOf, togglePool, type PoolKind } from "@/lib/game/pools";
import {
  INCLUSION_LEVELS,
  type GameConfig,
  type InclusionLevel,
  type PoolId,
} from "@/lib/game/types";

type GameSetupProps = {
  title: string;
  description: string;
  config: GameConfig;
  /** How many rounds these settings allow, for the live count. */
  countRounds: (config: GameConfig) => {
    available: number;
    approximate: boolean;
    unit: readonly [string, string];
  };
  onChange: (config: GameConfig) => void;
  onStart: () => void;
};

const REGION_SECTIONS: { kind: PoolKind; label?: string; collapsible?: boolean }[] = [
  { kind: "world" },
  { kind: "continent", label: "Continents" },
  { kind: "subregion", label: "Subregions", collapsible: true },
];

function PoolChip({
  id,
  label,
  title,
  selected,
  onToggle,
}: {
  id: PoolId;
  label: string;
  title?: string;
  selected: boolean;
  onToggle: (id: PoolId) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      title={title}
      onClick={() => onToggle(id)}
      className={`rounded-full border px-3 py-1 text-sm transition focus-visible:outline-2 focus-visible:outline-sky-400 ${
        selected
          ? "border-sky-400 bg-sky-500/20 text-white"
          : "border-neutral-700 text-neutral-300 hover:border-neutral-500"
      }`}
    >
      {label}
    </button>
  );
}

export function GameSetup({
  title,
  description,
  config,
  countRounds,
  onChange,
  onStart,
}: GameSetupProps) {
  const ids = useId();
  const { available, approximate, unit } = useMemo(
    () => countRounds(config),
    [countRounds, config],
  );
  const rounds =
    config.rules.rounds === "all" ? available : Math.min(config.rules.rounds, available);
  const mode = GAME_MODES[config.mode];
  const answerOptions = mode.answers;
  // Settings a mode fixes (name them all: every country, a fixed set of places) are hidden.
  const roundsFixed = mode.fixedRules?.rounds !== undefined;
  const selectedGroups = config.pools.filter((id) => poolKindOf(id) === "group").length;

  const toggle = (id: PoolId) => onChange({ ...config, pools: togglePool(config.pools, id) });
  const chipsFor = (kind: PoolKind) => (
    <div className="flex flex-wrap gap-2">
      {POOLS.filter((p) => p.kind === kind).map((pool) => (
        <PoolChip
          key={pool.id}
          id={pool.id}
          label={pool.label}
          title={pool.description}
          selected={config.pools.includes(pool.id)}
          onToggle={toggle}
        />
      ))}
    </div>
  );

  return (
    <form
      className="my-auto w-full max-w-2xl space-y-6 rounded-2xl border border-neutral-800 bg-neutral-950/90 p-4 shadow-2xl backdrop-blur sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (available > 0) onStart();
      }}
    >
      <header>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-1 text-sm text-neutral-300">{description}</p>
      </header>

      {answerOptions.length > 1 && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-neutral-200">Answer by</legend>
          <div className="flex flex-wrap gap-2">
            {answerOptions.map((option) => {
              const id = `${ids}-answer-${option}`;
              return (
                <label
                  key={option}
                  htmlFor={id}
                  className="cursor-pointer rounded-lg border border-neutral-700 px-3 py-1 text-sm has-checked:border-sky-400 has-checked:bg-sky-500/20 has-focus-visible:outline-2 has-focus-visible:outline-sky-400"
                >
                  <input
                    id={id}
                    type="radio"
                    name="answer"
                    className="sr-only"
                    checked={config.answer === option}
                    onChange={() => onChange({ ...config, answer: option })}
                  />
                  {ANSWER_LABELS[option]}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-neutral-200">Countries from</legend>
        {REGION_SECTIONS.map(({ kind, label, collapsible }) => {
          if (!label) return <div key={kind}>{chipsFor(kind)}</div>;
          return collapsible ? (
            <details key={kind} open={config.pools.some((id) => poolKindOf(id) === kind)}>
              <summary className="cursor-pointer text-xs tracking-wide text-neutral-400 uppercase">
                {label}
              </summary>
              <div className="mt-2">{chipsFor(kind)}</div>
            </details>
          ) : (
            <div key={kind} className="space-y-2">
              <p className="text-xs tracking-wide text-neutral-400 uppercase">{label}</p>
              {chipsFor(kind)}
            </div>
          );
        })}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-neutral-200">
          Only countries that are <span className="font-normal text-neutral-400">(optional)</span>
        </legend>
        {chipsFor("group")}
        {selectedGroups > 1 && (
          <div className="flex items-center gap-2 text-sm text-neutral-300">
            <span id={`${ids}-match`}>Match</span>
            <div role="group" aria-labelledby={`${ids}-match`} className="flex gap-1">
              {(["any", "all"] as const).map((match) => (
                <button
                  key={match}
                  type="button"
                  aria-pressed={config.groupMatch === match}
                  onClick={() => onChange({ ...config, groupMatch: match })}
                  className={`rounded-lg border px-2 py-0.5 ${
                    config.groupMatch === match
                      ? "border-sky-400 bg-sky-500/20 text-white"
                      : "border-neutral-700 text-neutral-400 hover:border-neutral-500"
                  }`}
                >
                  {match === "any" ? "any group" : "all groups"}
                </button>
              ))}
            </div>
          </div>
        )}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        {!roundsFixed && (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-neutral-200">Rounds</legend>
            <div className="flex flex-wrap gap-2">
              {ROUND_OPTIONS.map((option) => {
                const id = `${ids}-rounds-${option}`;
                return (
                  <label
                    key={option}
                    htmlFor={id}
                    className="cursor-pointer rounded-lg border border-neutral-700 px-3 py-1 text-sm has-checked:border-sky-400 has-checked:bg-sky-500/20 has-focus-visible:outline-2 has-focus-visible:outline-sky-400"
                  >
                    <input
                      id={id}
                      type="radio"
                      name="rounds"
                      className="sr-only"
                      checked={config.rules.rounds === option}
                      onChange={() =>
                        onChange({ ...config, rules: { ...config.rules, rounds: option } })
                      }
                    />
                    {option === "all" ? "All" : option}
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {!mode.fixedInclusion && (
          <div className="space-y-2">
            <label
              htmlFor={`${ids}-inclusion`}
              className="block text-sm font-semibold text-neutral-200"
            >
              Which places count
            </label>
            <select
              id={`${ids}-inclusion`}
              value={config.inclusion}
              onChange={(e) => onChange({ ...config, inclusion: e.target.value as InclusionLevel })}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm"
            >
              {INCLUSION_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {INCLUSION_LABELS[level]}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {mode.fixedRules?.borders === undefined && (
        <label className="flex items-center gap-2 text-sm text-neutral-200">
          <input
            type="checkbox"
            checked={config.rules.borders}
            onChange={(e) =>
              onChange({ ...config, rules: { ...config.rules, borders: e.target.checked } })
            }
            className="size-4 accent-sky-500"
          />
          Show borders <span className="text-neutral-500">(turn off for hard mode)</span>
        </label>
      )}

      {config.seed && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
          Challenge link: everyone who opens this link gets the same countries in the same order.{" "}
          <button
            type="button"
            className="underline underline-offset-2"
            onClick={() => onChange({ ...config, seed: "" })}
          >
            Use random countries instead
          </button>
        </p>
      )}

      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-neutral-400" aria-live="polite">
          {available === 0
            ? `No ${unit[1]} match these settings.`
            : roundsFixed
              ? `${available} ${available === 1 ? unit[0] : unit[1]} to name`
              : `${rounds} of ${approximate ? "about " : ""}${available} ${available === 1 ? unit[0] : unit[1]}`}
        </p>
        <button
          type="submit"
          disabled={available === 0}
          className="rounded-xl bg-sky-500 px-6 py-2.5 font-semibold text-black transition hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Start
        </button>
      </div>
    </form>
  );
}
