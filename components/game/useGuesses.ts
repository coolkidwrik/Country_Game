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
  const targetId = activeRound(state)?.targetId;

  const onCountryClick = useCallback(
    (country: GlobeCountry) => {
      setMapNames((names) =>
        country.id in names ? names : { ...names, [country.id]: country.name },
      );
      const accepted = targetId !== undefined && alsoAccept?.(country.id, targetId);
      guess(accepted ? targetId : country.id);
    },
    [guess, targetId, alsoAccept],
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
      const target = getCountry(state.round.targetId);
      if (!target) return false;

      const result = interpretTypedAnswer(input, target, COUNTRIES);
      switch (result.kind) {
        case "empty":
          return false;
        case "unknown":
          setNote(`“${input.trim()}” isn't a country we know. Check the spelling.`);
          return false; // keep the text so it can be fixed
        case "correct":
          setNote(null);
          guess(target.id);
          return true;
        case "wrong":
          if (alsoAccept?.(result.country.id, target.id)) {
            setNote(null);
            guess(target.id);
            return true;
          }
          if (state.round.wrongGuesses.includes(result.country.id)) {
            setNote(`You already guessed ${result.country.name}.`);
            return true;
          }
          setNote(null);
          guess(result.country.id);
          return true;
      }
    },
    [state, guess, setNote, alsoAccept],
  );

  /** The note to show instead of the usual feedback, if any. */
  const currentNote =
    state?.status === "playing" && note && note.round === roundIndex ? note.text : null;

  return { submit, note: currentNote, clearNote: () => setNote(null) };
}
