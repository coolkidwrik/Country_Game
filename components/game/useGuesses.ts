"use client";

import { useCallback, useState } from "react";
import type { GlobeCountry } from "@/components/globe/types";
import { COUNTRIES, getCountry } from "@/data";
import { interpretTypedAnswer } from "@/lib/game/answers";
import type { GameState } from "@/lib/game/reducer";
import type { CountryId } from "@/lib/game/types";

type Guess = (countryId: CountryId) => void;

/**
 * Optional rule for answers that should count as correct even though they name a different
 * country. Flag mode uses it for look-alike flags (Chad and Romania).
 */
export type AlsoAccept = (guessId: CountryId, targetId: CountryId) => boolean;

function activeRound(state: GameState | null) {
  return state?.status === "playing" || state?.status === "feedback" ? state.round : null;
}

/** Turns globe clicks into guesses, remembering map names of places that aren't quiz countries. */
export function useGlobeClicks(state: GameState | null, guess: Guess, alsoAccept?: AlsoAccept) {
  // Names of clicked places that aren't quiz countries (e.g. Antarctica), for feedback messages.
  const [mapNames, setMapNames] = useState<Readonly<Record<string, string>>>({});
  const targetIds = activeRound(state)?.targetIds;

  const onCountryClick = useCallback(
    (country: GlobeCountry) => {
      setMapNames((names) =>
        country.id in names ? names : { ...names, [country.id]: country.name },
      );
      const accepted = targetIds?.find((t) => alsoAccept?.(country.id, t));
      guess(accepted ?? country.id);
    },
    [guess, targetIds, alsoAccept],
  );

  const nameOf = (id: CountryId) => getCountry(id)?.name ?? mapNames[id] ?? id;
  return { onCountryClick, nameOf };
}

/**
 * Turns typed answers into guesses. Answers that don't count as a guess (text that isn't a
 * country, or a wrong country typed again) leave a note instead, which disappears when the
 * round changes.
 */
export function useTypedAnswers(state: GameState | null, guess: Guess, alsoAccept?: AlsoAccept) {
  const [note, setNoteState] = useState<{ round: number; text: string } | null>(null);
  const roundIndex = activeRound(state)?.index;

  const setNote = useCallback(
    (text: string | null) =>
      setNoteState(text === null || roundIndex === undefined ? null : { round: roundIndex, text }),
    [roundIndex],
  );

  const submit = useCallback(
    (input: string): boolean => {
      if (state?.status !== "playing") return false;
      const { round } = state;
      const found = new Set(round.found.map((f) => f.id));
      const targets = round.targetIds.map(getCountry).filter((c) => c !== undefined);

      // Check the answer against each target in turn. With several targets (spot the merge),
      // a typo-tolerant match for any of them counts.
      const results = targets.map((target) => ({
        target,
        result: interpretTypedAnswer(input, target, COUNTRIES),
      }));
      const first = results[0]?.result;
      if (!first || first.kind === "empty") return false;

      const hit = results.find(({ result }) => result.kind === "correct")?.target;
      if (hit) {
        if (found.has(hit.id)) {
          setNote(`You already found ${hit.name}.`);
          return true;
        }
        setNote(null);
        guess(hit.id);
        return true;
      }

      if (first.kind === "unknown") {
        setNote(`“${input.trim()}” isn't a country we know. Check the spelling.`);
        return false; // keep the text so it can be fixed
      }

      // A real country that isn't a target, unless it counts anyway (a look-alike flag).
      const named = first.kind === "wrong" ? first.country : null;
      if (!named) return false;
      const accepted = targets.find((t) => !found.has(t.id) && alsoAccept?.(named.id, t.id));
      if (accepted) {
        setNote(null);
        guess(accepted.id);
        return true;
      }
      if (round.wrongGuesses.includes(named.id)) {
        setNote(`You already guessed ${named.name}.`);
        return true;
      }
      setNote(null);
      guess(named.id);
      return true;
    },
    [state, guess, setNote, alsoAccept],
  );

  /** The note to show instead of the usual feedback, if any. */
  const currentNote =
    state?.status === "playing" && note && note.round === roundIndex ? note.text : null;

  return { submit, note: currentNote, clearNote: () => setNote(null) };
}
