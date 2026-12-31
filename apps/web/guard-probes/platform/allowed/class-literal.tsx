import type { Element } from "solid-js";

export function Box(): Element {
  return (
    <label>
      文章
      <textarea class="block w-full rounded-md border border-slate-300" />
    </label>
  );
}
