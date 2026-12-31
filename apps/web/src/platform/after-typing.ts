import { createEffect, createSignal } from "solid-js";

/**
 * The text a moment behind what is typed. The browser shows each keystroke before work that reads
 * this runs, and a run of fast keystrokes is worked on once.
 */
export function afterTyping(text: () => string): () => string {
  const [settled, setSettled] = createSignal("");
  createEffect(text, (value) => {
    const timer = setTimeout(() => {
      setSettled(value);
    }, 0);
    return () => {
      clearTimeout(timer);
    };
  });
  return settled;
}
