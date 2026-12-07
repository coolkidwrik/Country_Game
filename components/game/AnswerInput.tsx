"use client";

import { useEffect, useId, useRef, useState } from "react";

type AnswerInputProps = {
  /** Changes every round, so the box is cleared and refocused. */
  roundKey: string | number;
  disabled: boolean;
  /** Returns true if the answer was used (the box is then cleared). */
  onSubmit: (answer: string) => boolean;
  onType?: () => void;
};

/** The text box for typed answers. Enter submits. */
export function AnswerInput({ roundKey, disabled, onSubmit, onType }: AnswerInputProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [lastRound, setLastRound] = useState(roundKey);

  // New round: start with an empty box (adjusting state during render, as React recommends
  // instead of an effect, so the old answer never flashes).
  if (lastRound !== roundKey) {
    setLastRound(roundKey);
    setValue("");
  }

  useEffect(() => {
    if (!disabled) inputRef.current?.focus();
  }, [disabled, roundKey]);

  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled && onSubmit(value)) setValue("");
      }}
    >
      <label htmlFor={id} className="sr-only">
        Country name
      </label>
      <input
        ref={inputRef}
        id={id}
        type="text"
        value={value}
        disabled={disabled}
        onChange={(e) => {
          setValue(e.target.value);
          onType?.();
        }}
        placeholder="Type the country's name"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="send"
        className="min-w-0 flex-1 rounded-xl border border-neutral-600 bg-black/70 px-4 py-2.5 text-lg backdrop-blur placeholder:text-neutral-500 focus:border-sky-400 focus:outline-none disabled:opacity-50"
      />
      <button
        type="submit"
        disabled={disabled}
        className="rounded-xl bg-sky-500 px-4 py-2.5 font-semibold text-black hover:bg-sky-400 disabled:opacity-40"
      >
        Guess
      </button>
    </form>
  );
}
