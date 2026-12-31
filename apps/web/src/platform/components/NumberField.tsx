import { createSignal, createUniqueId, type Element } from "solid-js";
import { wholeNumberHint, wholeNumberIn, wholeNumberRange } from "../lib/whole-number";

export type NumberFieldProps = {
  label: string;
  min: number;
  max: number;
  onNumber: (value: number | undefined) => void;
};

/**
 * A labelled field for 目標の文字数 and the like. It reports undefined until the field holds a
 * whole number in range. Which numbers it takes is shown from the start, and said again in red
 * while the field holds anything else. The range is a second label, so it is part of the field's
 * name and a screen reader says it on reaching the field.
 */
export function NumberField(props: NumberFieldProps): Element {
  const id = createUniqueId();
  const [raw, setRaw] = createSignal("");
  const take = (next: string) => {
    setRaw(next);
    props.onNumber(wholeNumberIn(next, props.min, props.max));
  };
  const hint = () => wholeNumberHint(raw(), props.min, props.max);
  return (
    <div>
      <label for={id} class="field-label">
        {props.label}
      </label>
      <label for={id} class="field-range">
        {wholeNumberRange(props.min, props.max)}
      </label>
      <input
        id={id}
        class="field number-field"
        type="text"
        inputmode="numeric"
        aria-invalid={hint() === undefined ? undefined : "true"}
        value={raw()}
        // The page can be used before its code arrives, so take what was typed until then.
        // onSettled here would shift the ids that hydrate() finds elements by (ADR 0024).
        ref={(field) => {
          setTimeout(() => {
            if (field.value !== "") {
              take(field.value);
            }
          }, 0);
        }}
        onInput={(event) => {
          take(event.currentTarget.value);
        }}
      />
      {/* Kept in the page while empty: a live region inserted with its text is not announced. */}
      <p role="status" class="field-hint">
        {hint() ?? ""}
      </p>
    </div>
  );
}
